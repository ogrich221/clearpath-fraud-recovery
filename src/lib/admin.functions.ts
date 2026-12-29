import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAdmin } from "./admin-middleware";
import { audit, db, fail, requestOrigin, requestSummary, type AuditEntry } from "./admin.server";
import {
  PAGE_SIZE,
  type AuditPage,
  type AuditRow,
  type CaseDetail,
  type CaseRow,
  type ComplaintRow,
  type ConversationRow,
  type DocumentRow,
  type InvoiceRow,
  type Overview,
  type Paged,
  type UserDetail,
  type UserRow,
  type UserStatus,
} from "./admin-types";
import { CASE_STATUSES, CURRENCIES } from "./claim-schema";
import { CARD_NUMBER_PATTERN, SENSITIVE_DETAILS_MESSAGE } from "./contact-schema";
import { tellOwner } from "./owner-notify.server";
import { applyServiceFeeAdjustment, parseServiceFee } from "./service-fee";

/**
 * Every function here is administrator-only (requireAdmin) and writes to the audit log
 * before it changes anything, so nothing happens that is not recorded.
 */

const id = z.string().uuid();
const page = z.number().int().min(0).max(10_000).default(0);
const reason = z
  .string()
  .trim()
  .min(10, { message: "Please give a reason of at least 10 characters." })
  .max(500, { message: "Please keep the reason to 500 characters or fewer." });
const text = (max: number) => z.string().trim().max(max);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const AUDIT_COLUMNS = "seq, created_at, action, target_type, target_id, reason";
const today = () => new Date().toISOString().slice(0, 10);

/** Logs the intent first; if the work then fails, logs that it did not complete. */
async function logged<T>(adminId: string, entry: AuditEntry, work: () => Promise<T>): Promise<T> {
  await audit(adminId, entry);
  try {
    return await work();
  } catch (error) {
    await audit(adminId, { ...entry, action: `${entry.action}_failed` }).catch(() => undefined);
    throw error;
  }
}

async function namesFor(userIds: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return new Map();
  const { data, error } = await db.from("profiles").select("id, full_name").in("id", unique);
  if (error) fail("Could not load client names.", error.message);
  return new Map(data.map((row) => [row.id, row.full_name || "Name not given"]));
}

async function referencesFor(caseIds: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(caseIds)];
  if (unique.length === 0) return new Map();
  const { data, error } = await db.from("cases").select("id, reference").in("id", unique);
  if (error) fail("Could not load case references.", error.message);
  return new Map(data.map((row) => [row.id, row.reference]));
}

async function isAdminAccount(userId: string): Promise<boolean> {
  const { data } = await db.from("user_roles").select("id").eq("user_id", userId).eq("role", "admin").limit(1);
  return (data?.length ?? 0) > 0;
}

function resolveUserStatus(args: {
  suspendedAt: string | null | undefined;
  deletionRequested: boolean;
  invitedAt: string | null | undefined;
  lastSignInAt: string | null | undefined;
  approvedAt: string | null | undefined;
  appMetadata: Record<string, unknown> | undefined;
}): UserStatus {
  if (args.suspendedAt) return "suspended";
  if (args.deletionRequested) return "deletion_requested";
  if (args.invitedAt && !args.lastSignInAt) return "invited";
  const isApproved = Boolean(args.approvedAt) || args.appMetadata?.["approved"] === true;
  if (!isApproved) return "pending_approval";
  return "active";
}

async function loadAllClientUsers(): Promise<UserRow[]> {
  const [profilesRes, authRes, rolesRes, requestsRes] = await Promise.all([
    db.from("profiles").select("*").order("created_at", { ascending: false }),
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    db.from("user_roles").select("user_id").eq("role", "admin"),
    db.from("account_requests").select("user_id").eq("status", "pending"),
  ]);
  if (profilesRes.error) fail("Could not load client profiles.", profilesRes.error.message);
  if (authRes.error) fail("Could not load client accounts.", authRes.error.message);

  const adminIds = new Set((rolesRes.data ?? []).map((r) => r.user_id));
  const deletionIds = new Set((requestsRes.data ?? []).map((r) => r.user_id));
  const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));

  const rows: UserRow[] = [];
  for (const authUser of authRes.data.users) {
    if (adminIds.has(authUser.id)) continue;
    const profile = profileMap.get(authUser.id);
    const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
    const appMeta = (authUser.app_metadata ?? {}) as Record<string, unknown>;
    const fullName =
      profile?.full_name ||
      (typeof meta["full_name"] === "string" ? meta["full_name"] : "") ||
      (typeof meta["name"] === "string" ? meta["name"] : "");
    const country = profile?.country || (typeof meta["country"] === "string" ? meta["country"] : "");
    const phone = profile?.phone || (typeof meta["phone"] === "string" ? meta["phone"] : "");
    const status = resolveUserStatus({
      suspendedAt: profile?.suspended_at,
      deletionRequested: deletionIds.has(authUser.id),
      invitedAt: authUser.invited_at,
      lastSignInAt: authUser.last_sign_in_at,
      approvedAt: (profile as { approved_at?: string | null } | undefined)?.approved_at,
      appMetadata: appMeta,
    });
    rows.push({
      id: authUser.id,
      full_name: fullName,
      email: authUser.email ?? "",
      country,
      phone,
      status,
      created_at: profile?.created_at ?? authUser.created_at,
      service_fee: parseServiceFee(appMeta["service_fee"]),
    });
  }
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0));
  return rows;
}

/* ------------------------------- Overview ------------------------------- */

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async (): Promise<Overview> => {
    const [counts, recent, allUsers] = await Promise.all([
      db.rpc("admin_overview"),
      db.from("admin_audit_log").select(AUDIT_COLUMNS).order("seq", { ascending: false }).limit(8),
      loadAllClientUsers(),
    ]);
    if (counts.error) fail("Could not load the overview.", counts.error.message);
    if (recent.error) fail("Could not load recent activity.", recent.error.message);
    const pendingUsers = allUsers.filter((u) => u.status === "pending_approval");
    const base = counts.data as unknown as Omit<Overview, "recent" | "pending_users">;
    return {
      ...base,
      total_users: allUsers.length,
      pending_approvals: pendingUsers.length,
      pending_users: pendingUsers.slice(0, 10),
      recent: recent.data as AuditRow[],
    };
  });

export const recordAdminLogin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async ({ context }) => {
    const { ip, device } = requestSummary();
    await audit(context.userId, { action: "admin_signed_in", detail: { ip, device } });
    await tellOwner(
      "Admin sign-in alert",
      `The administrator account signed in to the Fundora Recovery dashboard.\nTime: ${new Date().toUTCString()}\nIP address: ${ip}\nDevice: ${device}\n\nIf this was not you, change the admin password straight away.`,
      `admin-login-${context.userId}-${Date.now()}`,
    );
    return { ok: true as const };
  });

/* --------------------------------- Users -------------------------------- */

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ search: text(100).default(""), status: text(30).default(""), page }).parse(input),
  )
  .handler(async ({ data }): Promise<Paged<UserRow>> => {
    const allUsers = await loadAllClientUsers();
    const q = data.search.trim().toLowerCase();
    const filtered = allUsers.filter(
      (row) =>
        (!data.status || row.status === data.status) &&
        (!q || `${row.full_name} ${row.email} ${row.country}`.toLowerCase().includes(q)),
    );
    const start = data.page * PAGE_SIZE;
    return {
      rows: filtered.slice(start, start + PAGE_SIZE),
      total: filtered.length,
    };
  });

export const adminGetUser = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ userId: z.string() }).parse(input))
  .handler(async ({ data }): Promise<UserDetail | null> => {
    if (!id.safeParse(data.userId).success) return null;
    const [profile, account, cases, request] = await Promise.all([
      db.from("profiles").select("*").eq("id", data.userId).maybeSingle(),
      db.auth.admin.getUserById(data.userId),
      db.from("cases").select("id, reference, scam_type, status, amount_lost, currency, date_reported").eq("user_id", data.userId).order("date_reported", { ascending: false }),
      db.from("account_requests").select("id").eq("user_id", data.userId).eq("status", "pending").limit(1),
    ]);
    if (profile.error) fail("Could not load this client.", profile.error.message);
    if (!profile.data || !account.data.user || (await isAdminAccount(data.userId))) return null;
    const user = account.data.user;
    const requestId = request.data?.[0]?.id ?? null;
    const status = resolveUserStatus({
      suspendedAt: profile.data.suspended_at,
      deletionRequested: Boolean(requestId),
      invitedAt: user.invited_at,
      lastSignInAt: user.last_sign_in_at,
      approvedAt: (profile.data as { approved_at?: string | null }).approved_at,
      appMetadata: (user.app_metadata ?? {}) as Record<string, unknown>,
    });
    const name = profile.data.full_name || "Name not given";
    return {
      id: profile.data.id,
      full_name: profile.data.full_name,
      email: user.email ?? "",
      country: profile.data.country,
      phone: profile.data.phone,
      status,
      created_at: profile.data.created_at,
      last_sign_in_at: user.last_sign_in_at ?? null,
      suspended_reason: profile.data.suspended_reason,
      deletion_request_id: requestId,
      service_fee: parseServiceFee((user.app_metadata ?? {})["service_fee"]),
      cases: (cases.data ?? []).map((row) => ({ ...row, client_name: name })),
    };
  });

export const adminUpdateUser = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ userId: id, fullName: text(100).min(1), phone: text(30), country: text(60) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (await isAdminAccount(data.userId)) throw new Error("Forbidden");
    return logged(context.userId, { action: "user_edited", targetType: "user", targetId: data.userId }, async () => {
      const { error } = await db
        .from("profiles")
        .update({ full_name: data.fullName, phone: data.phone, country: data.country })
        .eq("id", data.userId);
      if (error) fail("The client could not be saved.", error.message);
      return { ok: true as const };
    });
  });

export const adminInviteUser = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ email: z.string().trim().email().max(255), fullName: text(100).min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const origin = requestOrigin();
    return logged(context.userId, { action: "user_invited", targetType: "user", detail: { name: data.fullName } }, async () => {
      const { error } = await db.auth.admin.inviteUserByEmail(data.email, {
        data: { full_name: data.fullName, invited_by_admin: true },
        redirectTo: `${origin}/reset-password`,
      });
      if (error) {
        console.error("invite failed", error.message);
        return { ok: false as const, message: "The invitation could not be sent. The address may already have an account." };
      }
      return { ok: true as const };
    });
  });

export const adminUserAction = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: id,
        action: z.enum(["approve", "suspend", "reactivate", "reset_link", "approve_deletion", "decline_deletion"]),
        reason,
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    if (data.userId === context.userId || (await isAdminAccount(data.userId))) {
      throw new Error("This action is not available for the administrator account.");
    }
    const origin = requestOrigin();
    const names = {
      approve: "user_approved",
      suspend: "user_suspended",
      reactivate: "user_reactivated",
      reset_link: "password_reset_sent",
      approve_deletion: "deletion_approved",
      decline_deletion: "deletion_declined",
    } as const;
    const entry = { action: names[data.action], targetType: "user", targetId: data.userId, reason: data.reason };

    return logged(context.userId, entry, async () => {
      if (data.action === "approve") {
        const now = new Date().toISOString();
        const existing = await db.auth.admin.getUserById(data.userId);
        if (existing.error || !existing.data.user) fail("The account could not be loaded.", existing.error?.message);
        const prevMeta = (existing.data.user.app_metadata ?? {}) as Record<string, unknown>;
        const authUpdate = await db.auth.admin.updateUserById(data.userId, {
          app_metadata: {
            ...prevMeta,
            approved: true,
            approved_at: now,
            approved_by: context.userId,
          },
        });
        if (authUpdate.error) fail("The account could not be approved.", authUpdate.error.message);
        const { error: profileError } = await db
          .from("profiles")
          .update({ approved_at: now, approved_by: context.userId })
          .eq("id", data.userId);
        if (profileError && !profileError.message.includes("approved_at")) {
          fail("The account could not be approved.", profileError.message);
        }
      } else if (data.action === "suspend" || data.action === "reactivate") {
        const suspend = data.action === "suspend";
        const ban = await db.auth.admin.updateUserById(data.userId, { ban_duration: suspend ? "876000h" : "none" });
        if (ban.error) fail("The account could not be updated.", ban.error.message);
        const { error } = await db
          .from("profiles")
          .update({ suspended_at: suspend ? new Date().toISOString() : null, suspended_reason: suspend ? data.reason : null })
          .eq("id", data.userId);
        if (error) fail("The account could not be updated.", error.message);
      } else if (data.action === "reset_link") {
        const account = await db.auth.admin.getUserById(data.userId);
        const email = account.data.user?.email;
        if (!email) fail("This client has no email address.", account.error?.message);
        // The link goes straight to the client's inbox. The administrator never sees it.
        const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
        if (error) fail("The reset link could not be sent.", error.message);
      } else {
        const { data: pending } = await db.from("account_requests").select("id").eq("user_id", data.userId).eq("status", "pending").limit(1);
        const requestId = pending?.[0]?.id;
        if (!requestId) fail("This client has no open deletion request.", undefined);
        if (data.action === "decline_deletion") {
          const { error } = await db
            .from("account_requests")
            .update({ status: "declined", resolved_at: new Date().toISOString(), resolution_note: data.reason })
            .eq("id", requestId);
          if (error) fail("The request could not be updated.", error.message);
        } else {
          const { data: files } = await db.from("case_documents").select("storage_path").eq("user_id", data.userId);
          const paths = (files ?? []).map((file) => file.storage_path);
          if (paths.length > 0) {
            const removed = await db.storage.from("case-documents").remove(paths);
            if (removed.error) fail("The client's files could not be deleted.", removed.error.message);
          }
          const { error } = await db.auth.admin.deleteUser(data.userId);
          if (error) fail("The account could not be deleted.", error.message);
        }
      }
      return { ok: true as const };
    });
  });

/* --------------------------------- Cases -------------------------------- */

export const adminListCases = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ search: text(40).default(""), status: text(30).default(""), page }).parse(input),
  )
  .handler(async ({ data }): Promise<Paged<CaseRow>> => {
    let query = db
      .from("cases")
      .select("id, user_id, reference, scam_type, status, amount_lost, currency, date_reported", { count: "exact" });
    if (data.status) query = query.eq("status", data.status);
    if (data.search) query = query.ilike("reference", `%${data.search.replace(/[%_\\]/g, "")}%`);
    const { data: rows, error, count } = await query
      .order("date_reported", { ascending: false })
      .order("id")
      .range(data.page * PAGE_SIZE, data.page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) fail("Could not load cases.", error.message);
    const names = await namesFor(rows.map((row) => row.user_id));
    return {
      rows: rows.map(({ user_id, ...row }) => ({ ...row, client_name: names.get(user_id) ?? "Name not given" })),
      total: count ?? rows.length,
    };
  });

export const adminGetCase = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ caseId: z.string() }).parse(input))
  .handler(async ({ data }): Promise<CaseDetail | null> => {
    if (!id.safeParse(data.caseId).success) return null;
    const { data: record, error } = await db.from("cases").select("*").eq("id", data.caseId).maybeSingle();
    if (error) fail("Could not load this case.", error.message);
    if (!record) return null;
    const [profile, account, tasks, notes, history, messages, documents, invoices] = await Promise.all([
      db.from("profiles").select("full_name").eq("id", record.user_id).maybeSingle(),
      db.auth.admin.getUserById(record.user_id),
      db.from("case_steps").select("id, title, detail, due_date, completed_at, kind").eq("case_id", record.id).order("created_at", { ascending: false }),
      db.from("case_notes").select("id, body, created_at").eq("case_id", record.id).order("created_at", { ascending: false }),
      db.from("case_status_history").select("id, from_status, to_status, evidence, created_at").eq("case_id", record.id).order("created_at", { ascending: false }),
      db.from("case_messages").select("id, sender, body, created_at").eq("case_id", record.id).order("created_at").limit(500),
      db.from("case_documents").select("id, file_name, size_bytes, created_at").eq("user_id", record.user_id).order("created_at", { ascending: false }),
      db.from("case_invoices").select("*").eq("case_id", record.id).order("issued_on", { ascending: false }),
    ]);
    const name = profile.data?.full_name || "Name not given";
    return {
      id: record.id,
      reference: record.reference,
      client_name: name,
      scam_type: record.scam_type,
      status: record.status,
      amount_lost: record.amount_lost,
      currency: record.currency,
      date_reported: record.date_reported,
      user_id: record.user_id,
      client_email: account.data.user?.email ?? "",
      incident_date: record.incident_date,
      summary: record.summary,
      officer_name: record.officer_name,
      officer_role: record.officer_role,
      agreed_fee: record.agreed_fee,
      tasks: tasks.data ?? [],
      notes: notes.data ?? [],
      history: history.data ?? [],
      messages: messages.data ?? [],
      documents: (documents.data ?? []).map((doc) => ({
        ...doc,
        client_name: name,
        case_id: record.id,
        case_reference: record.reference,
      })),
      invoices: (invoices.data ?? []).map(({ user_id: _u, created_at: _c, ...row }) => ({
        ...row,
        case_reference: record.reference,
        client_name: name,
      })),
    };
  });

export const adminUpdateCaseStatus = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        caseId: id,
        status: z.enum(CASE_STATUSES.map((item) => item.value) as [string, ...string[]]),
        evidence: z
          .string()
          .trim()
          .min(10, { message: "Record the evidence for this change (at least 10 characters)." })
          .max(2000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: record } = await db.from("cases").select("status, reference").eq("id", data.caseId).maybeSingle();
    if (!record) fail("That case was not found.", undefined);
    if (record.status === data.status) return { ok: false as const, message: "The case already has that status." };
    const entry = {
      action: "case_status_changed",
      targetType: "case",
      targetId: record.reference,
      reason: data.evidence,
      detail: { from: record.status, to: data.status },
    };
    return logged(context.userId, entry, async () => {
      const history = await db
        .from("case_status_history")
        .insert({ case_id: data.caseId, from_status: record.status, to_status: data.status, evidence: data.evidence });
      if (history.error) fail("The evidence could not be recorded, so the status was not changed.", history.error.message);
      const { error } = await db.from("cases").update({ status: data.status }).eq("id", data.caseId);
      if (error) fail("The status could not be changed.", error.message);
      return { ok: true as const };
    });
  });

export const adminUpdateCaseDetails = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ caseId: id, officerName: text(100), officerRole: text(100), agreedFee: text(1000) }).parse(input),
  )
  .handler(async ({ data, context }) =>
    logged(context.userId, { action: "case_details_updated", targetType: "case", targetId: data.caseId }, async () => {
      const { error } = await db
        .from("cases")
        .update({
          officer_name: data.officerName || null,
          officer_role: data.officerRole || null,
          agreed_fee: data.agreedFee || null,
        })
        .eq("id", data.caseId);
      if (error) fail("The case could not be saved.", error.message);
      return { ok: true as const };
    }),
  );

export const adminAddTask = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        caseId: id,
        kind: z.enum(["task", "document_request"]),
        title: text(200).min(1, { message: "Please describe what the client must do." }),
        detail: text(1000),
        dueDate: day.or(z.literal("")),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: record } = await db.from("cases").select("user_id, reference").eq("id", data.caseId).maybeSingle();
    if (!record) fail("That case was not found.", undefined);
    const action = data.kind === "document_request" ? "documents_requested" : "task_set";
    return logged(context.userId, { action, targetType: "case", targetId: record.reference }, async () => {
      const { error } = await db.from("case_steps").insert({
        case_id: data.caseId,
        user_id: record.user_id,
        kind: data.kind,
        title: data.title,
        detail: data.detail || null,
        due_date: data.dueDate || null,
      });
      if (error) fail("The task could not be saved.", error.message);
      return { ok: true as const };
    });
  });

export const adminSetTaskDone = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ taskId: id, done: z.boolean() }).parse(input))
  .handler(async ({ data, context }) =>
    logged(context.userId, { action: "task_updated", targetType: "task", targetId: data.taskId, detail: { done: data.done } }, async () => {
      const { error } = await db
        .from("case_steps")
        .update({ completed_at: data.done ? new Date().toISOString() : null })
        .eq("id", data.taskId);
      if (error) fail("The task could not be updated.", error.message);
      return { ok: true as const };
    }),
  );

export const adminAddNote = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ caseId: id, body: text(4000).min(1) }).parse(input))
  .handler(async ({ data, context }) =>
    logged(context.userId, { action: "note_added", targetType: "case", targetId: data.caseId }, async () => {
      const { error } = await db.from("case_notes").insert({ case_id: data.caseId, body: data.body });
      if (error) fail("The note could not be saved.", error.message);
      return { ok: true as const };
    }),
  );

export const adminReply = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        caseId: id,
        body: text(2000)
          .min(1, { message: "Please write a message first." })
          .refine((value) => !CARD_NUMBER_PATTERN.test(value), { message: SENSITIVE_DETAILS_MESSAGE }),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: record } = await db.from("cases").select("user_id, reference").eq("id", data.caseId).maybeSingle();
    if (!record) fail("That case was not found.", undefined);
    return logged(context.userId, { action: "message_sent", targetType: "case", targetId: record.reference }, async () => {
      const { error } = await db
        .from("case_messages")
        .insert({ case_id: data.caseId, user_id: record.user_id, sender: "officer", body: data.body });
      if (error) fail("The message could not be sent.", error.message);
      return { ok: true as const };
    });
  });

/* ------------------------- Documents and messages ------------------------ */

export const adminListDocuments = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ page }).parse(input))
  .handler(async ({ data }): Promise<Paged<DocumentRow>> => {
    const { data: rows, error, count } = await db
      .from("case_documents")
      .select("id, user_id, case_id, file_name, size_bytes, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.page * PAGE_SIZE, data.page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) fail("Could not load documents.", error.message);
    const [names, references] = await Promise.all([
      namesFor(rows.map((row) => row.user_id)),
      referencesFor(rows.flatMap((row) => (row.case_id ? [row.case_id] : []))),
    ]);
    return {
      rows: rows.map(({ user_id, ...row }) => ({
        ...row,
        client_name: names.get(user_id) ?? "Name not given",
        case_reference: row.case_id ? (references.get(row.case_id) ?? null) : null,
      })),
      total: count ?? rows.length,
    };
  });

/** A link that works for one minute. Opening a client's document is always logged. */
export const adminDocumentLink = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ documentId: id }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: doc } = await db.from("case_documents").select("storage_path, file_name").eq("id", data.documentId).maybeSingle();
    if (!doc) fail("That document was not found.", undefined);
    return logged(context.userId, { action: "document_opened", targetType: "document", targetId: data.documentId }, async () => {
      const { data: link, error } = await db.storage
        .from("case-documents")
        .createSignedUrl(doc.storage_path, 60, { download: doc.file_name });
      if (error || !link) fail("That document could not be opened.", error?.message);
      return { url: link.signedUrl };
    });
  });

export const adminListConversations = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .handler(async (): Promise<ConversationRow[]> => {
    const { data, error } = await db.rpc("admin_conversations");
    if (error) fail("Could not load messages.", error.message);
    return data.map((row) => ({ ...row, client_name: row.client_name || "Name not given", last_body: row.last_body.slice(0, 200) }));
  });

/* -------------------------------- Payments ------------------------------- */

export const adminListInvoices = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ page }).parse(input))
  .handler(async ({ data }): Promise<Paged<InvoiceRow>> => {
    const { data: rows, error, count } = await db
      .from("case_invoices")
      .select("*", { count: "exact" })
      .order("issued_on", { ascending: false })
      .order("id")
      .range(data.page * PAGE_SIZE, data.page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) fail("Could not load payments.", error.message);
    const [names, references] = await Promise.all([
      namesFor(rows.map((row) => row.user_id)),
      referencesFor(rows.map((row) => row.case_id)),
    ]);
    return {
      rows: rows.map(({ user_id, created_at: _c, ...row }) => ({
        ...row,
        client_name: names.get(user_id) ?? "Name not given",
        case_reference: references.get(row.case_id) ?? "",
      })),
      total: count ?? rows.length,
    };
  });

const serial = (prefix: string) =>
  `${prefix}-${today().replace(/-/g, "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

export const adminAdjustServiceFee = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        userId: id,
        operation: z.enum(["add", "minus"]),
        amount: z.number().positive({ message: "Enter an amount above zero." }).max(999_999_999),
        currency: z.enum(CURRENCIES),
        description: text(200).default("Fee for services"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    if (await isAdminAccount(data.userId)) {
      throw new Error("This action is not available for the administrator account.");
    }
    const existing = await db.auth.admin.getUserById(data.userId);
    if (existing.error || !existing.data.user) {
      fail("The client account could not be loaded.", existing.error?.message);
    }
    const prevMeta = (existing.data.user.app_metadata ?? {}) as Record<string, unknown>;
    const currentFee = parseServiceFee(prevMeta["service_fee"]);
    const nextFee = applyServiceFeeAdjustment(currentFee, {
      operation: data.operation,
      amount: data.amount,
      currency: data.currency,
      description: data.description || "Fee for services",
    });

    const actionName = data.operation === "add" ? "service_fee_added" : "service_fee_deducted";
    const entry = {
      action: actionName,
      targetType: "user",
      targetId: data.userId,
      reason: data.description || "Fee for services",
      detail: {
        operation: data.operation,
        amount: data.amount,
        currency: data.currency,
        balance_after: nextFee.balance,
      },
    };

    return logged(context.userId, entry, async () => {
      const authUpdate = await db.auth.admin.updateUserById(data.userId, {
        app_metadata: {
          ...prevMeta,
          service_fee: nextFee,
        },
      });
      if (authUpdate.error) fail("The service fee could not be updated.", authUpdate.error.message);

      // Keep the client's most recent case agreed_fee in sync if they have a case.
      const { data: latestCase } = await db
        .from("cases")
        .select("id")
        .eq("user_id", data.userId)
        .order("date_reported", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latestCase) {
        const formatted = `${nextFee.currency} ${nextFee.balance.toFixed(2)} — Fee for services`;
        await db.from("cases").update({ agreed_fee: formatted }).eq("id", latestCase.id);
      }

      return { ok: true as const, service_fee: nextFee };
    });
  });

export const adminCreateInvoice = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        caseId: id,
        description: text(300).min(1, { message: "Please describe what the invoice is for." }),
        amount: z.number().positive({ message: "Enter an amount above zero." }).max(999_999_999),
        currency: z.enum(CURRENCIES),
        dueOn: day,
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: record } = await db.from("cases").select("user_id, reference, agreed_fee").eq("id", data.caseId).maybeSingle();
    if (!record) fail("That case was not found.", undefined);
    if (!record.agreed_fee) {
      return { ok: false as const, message: "Record the agreed fee on the case before issuing an invoice." };
    }
    const number = serial("INV");
    const entry = { action: "invoice_issued", targetType: "invoice", targetId: number, detail: { case: record.reference, amount: data.amount, currency: data.currency } };
    return logged(context.userId, entry, async () => {
      const { error } = await db.from("case_invoices").insert({
        case_id: data.caseId,
        user_id: record.user_id,
        kind: "invoice",
        number,
        description: data.description,
        amount: data.amount,
        currency: data.currency,
        due_on: data.dueOn,
      });
      if (error) fail("The invoice could not be issued.", error.message);
      return { ok: true as const };
    });
  });

export const adminInvoiceAction = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ invoiceId: id, action: z.enum(["mark_paid", "refund", "cancel"]), reason }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: invoice } = await db.from("case_invoices").select("*").eq("id", data.invoiceId).maybeSingle();
    if (!invoice || invoice.kind !== "invoice") fail("That invoice was not found.", undefined);
    const allowed =
      (data.action === "mark_paid" && invoice.status === "due") ||
      (data.action === "refund" && invoice.status === "paid") ||
      (data.action === "cancel" && invoice.status === "due");
    if (!allowed) return { ok: false as const, message: "That is not possible for this invoice in its current state." };
    const names = { mark_paid: "invoice_paid", refund: "invoice_refunded", cancel: "invoice_cancelled" } as const;
    const entry = { action: names[data.action], targetType: "invoice", targetId: invoice.number, reason: data.reason };
    return logged(context.userId, entry, async () => {
      const change =
        data.action === "mark_paid"
          ? { status: "paid", paid_on: today() }
          : data.action === "refund"
            ? { status: "refunded", refunded_on: today(), refund_reason: data.reason }
            : { status: "cancelled" };
      const { error } = await db.from("case_invoices").update(change).eq("id", invoice.id);
      if (error) fail("The invoice could not be updated.", error.message);
      if (data.action === "mark_paid") {
        const receipt = await db.from("case_invoices").insert({
          case_id: invoice.case_id,
          user_id: invoice.user_id,
          kind: "receipt",
          number: serial("RCT"),
          description: `Receipt for ${invoice.number}`,
          amount: invoice.amount,
          currency: invoice.currency,
          status: "paid",
          paid_on: today(),
        });
        if (receipt.error) fail("The receipt could not be issued.", receipt.error.message);
      }
      return { ok: true as const };
    });
  });

/* ----------------------------- Audit and export -------------------------- */

export const adminListAudit = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ action: text(60).default(""), page }).parse(input))
  .handler(async ({ data }): Promise<AuditPage> => {
    let query = db.from("admin_audit_log").select(AUDIT_COLUMNS, { count: "exact" });
    if (data.action) query = query.eq("action", data.action);
    const [rows, integrity] = await Promise.all([
      query.order("seq", { ascending: false }).range(data.page * PAGE_SIZE, data.page * PAGE_SIZE + PAGE_SIZE - 1),
      db.rpc("admin_audit_verify"),
    ]);
    if (rows.error) fail("Could not load the audit log.", rows.error.message);
    if (integrity.error) fail("Could not check the audit log.", integrity.error.message);
    return {
      rows: rows.data as AuditRow[],
      total: rows.count ?? rows.data.length,
      integrity: integrity.data as unknown as AuditPage["integrity"],
    };
  });

type ExportRow = Record<string, string | number | null>;

/** Returns up to 5,000 rows for a download, and records the export first. */
export const adminExport = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ kind: z.enum(["users", "cases", "payments", "audit"]) }).parse(input))
  .handler(async ({ data, context }): Promise<{ rows: ExportRow[] }> => {
    let rows: ExportRow[] = [];
    if (data.kind === "users") {
      const result = await db.rpc("admin_list_users", { _search: "", _status: "", _limit: 5000, _offset: 0 });
      if (result.error) fail("The export could not be prepared.", result.error.message);
      rows = result.data.map(({ total: _t, id: _i, ...row }) => row);
    } else if (data.kind === "cases") {
      const result = await db.from("cases").select("reference, scam_type, status, amount_lost, currency, incident_date, date_reported, officer_name").order("date_reported", { ascending: false }).limit(5000);
      if (result.error) fail("The export could not be prepared.", result.error.message);
      rows = result.data;
    } else if (data.kind === "payments") {
      const result = await db.from("case_invoices").select("number, kind, description, amount, currency, status, issued_on, due_on, paid_on, refunded_on, refund_reason").order("issued_on", { ascending: false }).limit(5000);
      if (result.error) fail("The export could not be prepared.", result.error.message);
      rows = result.data;
    } else {
      const result = await db.from("admin_audit_log").select(`${AUDIT_COLUMNS}, row_hash`).order("seq", { ascending: false }).limit(5000);
      if (result.error) fail("The export could not be prepared.", result.error.message);
      rows = result.data as unknown as ExportRow[];
    }
    await audit(context.userId, { action: "data_exported", targetType: "export", targetId: data.kind, detail: { rows: rows.length } });
    return { rows };
  });

/* -------------------------------- Complaints ----------------------------- */

const COMPLAINT_COLUMNS = "id, reference, complainant_name, complainant_contact, received_on, due_on, summary, status, resolution";

export const adminListComplaints = createServerFn({ method: "GET" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) => z.object({ status: text(20).default("") }).parse(input))
  .handler(async ({ data }): Promise<ComplaintRow[]> => {
    let query = db.from("complaints").select(COMPLAINT_COLUMNS);
    if (data.status) query = query.eq("status", data.status);
    const { data: rows, error } = await query.order("received_on", { ascending: false }).order("id").limit(500);
    if (error) fail("Could not load complaints.", error.message);
    return rows;
  });

export const adminCreateComplaint = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z
      .object({
        name: text(100).min(1, { message: "Please enter who made the complaint." }),
        contact: text(255),
        receivedOn: day,
        dueOn: day.or(z.literal("")),
        summary: text(4000).min(1, { message: "Please summarise the complaint." }),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) =>
    logged(context.userId, { action: "complaint_logged", targetType: "complaint" }, async () => {
      const { error } = await db.from("complaints").insert({
        complainant_name: data.name,
        complainant_contact: data.contact,
        received_on: data.receivedOn,
        due_on: data.dueOn || null,
        summary: data.summary,
      });
      if (error) fail("The complaint could not be saved.", error.message);
      return { ok: true as const };
    }),
  );

export const adminUpdateComplaint = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((input: unknown) =>
    z.object({ complaintId: id, status: z.enum(["open", "investigating", "resolved"]), reason }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: row } = await db.from("complaints").select("reference").eq("id", data.complaintId).maybeSingle();
    if (!row) fail("That complaint was not found.", undefined);
    const entry = { action: "complaint_updated", targetType: "complaint", targetId: row.reference, reason: data.reason, detail: { status: data.status } };
    return logged(context.userId, entry, async () => {
      const { error } = await db
        .from("complaints")
        .update({ status: data.status, resolution: data.status === "resolved" ? data.reason : null })
        .eq("id", data.complaintId);
      if (error) fail("The complaint could not be updated.", error.message);
      return { ok: true as const };
    });
  });
