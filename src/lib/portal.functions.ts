import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { claimDetailsSchema, messageSchema } from "./claim-schema";
import { tellOwner } from "./owner-notify.server";
import { EMPTY_SERVICE_FEE, parseServiceFee, type ServiceFeeState } from "./service-fee";

/** Every function here runs as the signed-in client, so the database's own access rules apply. */

export const getClientServiceFee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ServiceFeeState> => {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    if (error || !data.user) return EMPTY_SERVICE_FEE;
    const raw = (data.user.app_metadata ?? {})["service_fee"];
    return parseServiceFee(raw);
  });

export const submitClaim = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => claimDetailsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("cases")
      .insert({
        user_id: context.userId,
        scam_type: data.scamType,
        incident_date: data.incidentDate,
        amount_lost: data.amountLost,
        currency: data.currency,
        summary: data.summary,
      })
      .select("id, reference")
      .single();
    if (error || !row) {
      console.error("claim not stored", error?.message);
      return { ok: false as const };
    }
    await tellOwner(
      `New claim submitted: ${row.reference}`,
      `Reference: ${row.reference}\nType: ${data.scamType}\nIncident date: ${data.incidentDate}\nApproximate amount: ${data.amountLost} ${data.currency}\n\n${data.summary}\n\nAssign a case officer and review the claim in the admin dashboard, under Cases.`,
      `claim-${row.id}`,
    );
    return { ok: true as const, reference: row.reference };
  });

export const sendClientMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => messageSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("case_messages")
      .insert({ case_id: data.caseId, user_id: context.userId, body: data.body })
      .select("id")
      .single();
    if (error || !row) {
      console.error("message not stored", error?.message);
      return { ok: false as const };
    }
    const { data: caseRow } = await context.supabase
      .from("cases")
      .select("reference")
      .eq("id", data.caseId)
      .maybeSingle();
    await tellOwner(
      `New client message on ${caseRow?.reference ?? "a case"}`,
      `${data.body}\n\nReply from the admin dashboard, under Messages.`,
      `message-${row.id}`,
    );
    return { ok: true as const };
  });

export const requestAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: existing } = await context.supabase
      .from("account_requests")
      .select("id")
      .eq("status", "pending")
      .limit(1);
    if (existing && existing.length > 0) return { ok: true as const };
    const { data: row, error } = await context.supabase
      .from("account_requests")
      .insert({ user_id: context.userId, kind: "account_deletion" })
      .select("id")
      .single();
    if (error || !row) {
      console.error("deletion request not stored", error?.message);
      return { ok: false as const };
    }
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "unknown email";
    await tellOwner(
      "Account deletion request",
      `A client (${email}) has asked for their account and records to be deleted.\nApprove or decline the request from the admin dashboard, under Users.`,
      `deletion-${row.id}`,
    );
    return { ok: true as const };
  });
