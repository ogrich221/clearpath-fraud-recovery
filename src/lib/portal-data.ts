import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type CaseRecord = Tables<"cases">;
export type CaseStep = Tables<"case_steps">;
export type CaseDocument = Tables<"case_documents">;
export type CaseMessage = Tables<"case_messages">;
export type CaseInvoice = Tables<"case_invoices">;
export type ActivityEntry = Tables<"activity_log">;

export interface PortalData {
  email: string;
  profile: Profile | null;
  caseRecord: CaseRecord | null;
  steps: CaseStep[];
  documents: CaseDocument[];
  messages: CaseMessage[];
  invoices: CaseInvoice[];
  activity: ActivityEntry[];
  deletionRequested: boolean;
  /** Set when the client's most recent deletion request was declined by the team. */
  deletionDeclined: { note: string | null; resolvedAt: string | null } | null;
}

function fail(what: string, message: string): never {
  console.error(`could not load ${what}`, message);
  throw new Error(`Could not load ${what}.`);
}

/** Everything the signed-in client may see. The database returns only their own rows. */
async function loadPortal(userId: string, email: string): Promise<PortalData> {
  const [profile, caseResult, documents, activity, requests] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("cases")
      .select("*")
      .eq("user_id", userId)
      .order("date_reported", { ascending: false })
      .order("id")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("case_documents")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(200),
    supabase
      .from("activity_log")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(25),
    supabase
      .from("account_requests")
      .select("id, status, resolution_note, resolved_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(5),
  ]);
  if (profile.error) fail("your profile", profile.error.message);
  if (caseResult.error) fail("your case", caseResult.error.message);
  if (documents.error) fail("your documents", documents.error.message);
  if (activity.error) fail("your activity", activity.error.message);
  if (requests.error) fail("your account requests", requests.error.message);

  const caseRecord = caseResult.data;
  let steps: CaseStep[] = [];
  let messages: CaseMessage[] = [];
  let invoices: CaseInvoice[] = [];
  if (caseRecord) {
    const [stepRows, messageRows, invoiceRows] = await Promise.all([
      supabase
        .from("case_steps")
        .select("*")
        .eq("case_id", caseRecord.id)
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("id"),
      supabase
        .from("case_messages")
        .select("*")
        .eq("case_id", caseRecord.id)
        .order("created_at", { ascending: true })
        .order("id")
        .limit(500),
      supabase
        .from("case_invoices")
        .select("*")
        .eq("case_id", caseRecord.id)
        .order("issued_on", { ascending: false })
        .order("id"),
    ]);
    if (stepRows.error) fail("your next steps", stepRows.error.message);
    if (messageRows.error) fail("your messages", messageRows.error.message);
    if (invoiceRows.error) fail("your payments", invoiceRows.error.message);
    steps = stepRows.data;
    messages = messageRows.data;
    invoices = invoiceRows.data;
  }

  return {
    email,
    profile: profile.data,
    caseRecord,
    steps,
    documents: documents.data,
    messages,
    invoices,
    activity: activity.data,
    deletionRequested: requests.data.some((row) => row.status === "pending"),
    deletionDeclined:
      requests.data[0]?.status === "declined"
        ? { note: requests.data[0].resolution_note, resolvedAt: requests.data[0].resolved_at }
        : null,
  };
}

export const portalQuery = (userId: string, email: string) =>
  queryOptions({
    queryKey: ["portal", userId],
    queryFn: () => loadPortal(userId, email),
    staleTime: 30_000,
  });

export function initials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? email[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatMoney(amount: number | null, currency: string): string {
  if (amount === null) return "Not stated";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ACTIVITY_LABELS: Record<string, string> = {
  signed_in: "Signed in",
  signed_out: "Signed out",
  password_changed: "Password changed",
  two_factor_enabled: "Two-factor authentication turned on",
  two_factor_disabled: "Two-factor authentication turned off",
  data_downloaded: "Downloaded a copy of your data",
  profile_updated: "Profile updated",
  claim_submitted: "Claim submitted",
  document_uploaded: "Document uploaded",
  document_deleted: "Document deleted",
  message_sent: "Message sent",
  deletion_requested: "Account deletion requested",
};

/* ------------------------------------------------------------------ */
/* Sample data: shown only in the design preview, always labelled.     */
/* ------------------------------------------------------------------ */

const SAMPLE_USER = "00000000-0000-4000-8000-000000000001";
const SAMPLE_CASE = "00000000-0000-4000-8000-000000000002";
const sid = (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`;

export const SAMPLE_PORTAL_DATA: PortalData = {
  email: "sample.client@example.com",
  profile: {
    id: SAMPLE_USER,
    full_name: "Sample Client",
    phone: "+1 555 0100",
    country: "United States",
    avatar_url: "",
    profile_pin: "123456",
    approved_at: "2026-12-01T10:00:00Z",
    approved_by: null,
    notify_case_updates: true,
    notify_messages: true,
    suspended_at: null,
    suspended_reason: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
  },
  caseRecord: {
    id: SAMPLE_CASE,
    user_id: SAMPLE_USER,
    reference: "FR-SAMPLE01",
    scam_type: "Investment or forex scam",
    incident_date: "2026-11-18",
    amount_lost: 4200,
    currency: "USD",
    summary:
      "Sample summary: payments were sent by bank transfer to a trading platform that later stopped responding.",
    status: "evidence_needed",
    officer_name: "Sample Officer",
    officer_role: "Case officer (sample)",
    agreed_fee: "Sample fee: a fixed fee agreed in writing before any work starts.",
    date_reported: "2026-12-01T10:05:00Z",
    updated_at: "2026-12-10T09:00:00Z",
  },
  steps: [
    {
      id: sid(1),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      title: "Upload your bank statements for November",
      detail: "Hide all but the last four digits of account and card numbers before uploading.",
      due_date: "2027-01-08",
      completed_at: null,
      kind: "task",
      created_at: "2026-12-10T09:00:00Z",
    },
    {
      id: sid(2),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      title: "Send screenshots of your conversation with the platform",
      detail: null,
      due_date: "2027-01-12",
      completed_at: null,
      kind: "task",
      created_at: "2026-12-10T09:00:00Z",
    },
    {
      id: sid(3),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      title: "Report the fraud to your bank",
      detail: "Completed by you. Keep the bank's reference number.",
      due_date: "2026-12-05",
      completed_at: "2026-12-04T15:00:00Z",
      kind: "task",
      created_at: "2026-12-02T09:00:00Z",
    },
  ],
  documents: [
    {
      id: sid(4),
      user_id: SAMPLE_USER,
      case_id: SAMPLE_CASE,
      storage_path: "sample/payment-confirmation.pdf",
      file_name: "payment-confirmation (sample).pdf",
      size_bytes: 184_320,
      mime_type: "application/pdf",
      created_at: "2026-12-03T11:20:00Z",
    },
    {
      id: sid(5),
      user_id: SAMPLE_USER,
      case_id: SAMPLE_CASE,
      storage_path: "sample/chat-screenshot.png",
      file_name: "chat-screenshot (sample).png",
      size_bytes: 912_000,
      mime_type: "image/png",
      created_at: "2026-12-03T11:24:00Z",
    },
  ],
  messages: [
    {
      id: sid(6),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      sender: "officer",
      body: "Sample message: thank you for your claim. I have read your summary and listed the records I need under Next steps.",
      created_at: "2026-12-10T09:05:00Z",
    },
    {
      id: sid(7),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      sender: "client",
      body: "Sample message: thank you. I will upload the statements this week.",
      created_at: "2026-12-10T12:40:00Z",
    },
  ],
  invoices: [
    {
      id: sid(8),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      kind: "invoice",
      number: "INV-SAMPLE-001",
      description: "Sample invoice: agreed fixed fee",
      amount: 150,
      currency: "USD",
      status: "paid",
      issued_on: "2026-12-02",
      due_on: "2026-12-16",
      paid_on: "2026-12-03",
      refunded_on: null,
      refund_reason: null,
      created_at: "2026-12-02T09:00:00Z",
    },
    {
      id: sid(9),
      case_id: SAMPLE_CASE,
      user_id: SAMPLE_USER,
      kind: "receipt",
      number: "RCT-SAMPLE-001",
      description: "Sample receipt for INV-SAMPLE-001",
      amount: 150,
      currency: "USD",
      status: "paid",
      issued_on: "2026-12-03",
      due_on: null,
      paid_on: "2026-12-03",
      refunded_on: null,
      refund_reason: null,
      created_at: "2026-12-03T09:00:00Z",
    },
  ],
  activity: [
    { id: sid(10), user_id: SAMPLE_USER, action: "signed_in", detail: null, created_at: "2026-12-10T12:35:00Z" },
    { id: sid(11), user_id: SAMPLE_USER, action: "message_sent", detail: null, created_at: "2026-12-10T12:40:00Z" },
    {
      id: sid(12),
      user_id: SAMPLE_USER,
      action: "document_uploaded",
      detail: "chat-screenshot (sample).png",
      created_at: "2026-12-03T11:24:00Z",
    },
  ],
  deletionRequested: false,
  deletionDeclined: null,
};
