import { getRequest } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";

/** Service-role client. Import this module only from handlers that have already verified the administrator. */
export const db = supabaseAdmin;

export interface AuditEntry {
  action: string;
  targetType?: string;
  targetId?: string;
  reason?: string;
  detail?: Record<string, Json>;
}

/** Adds a sealed entry to the audit log. An action that cannot be logged is refused. */
export async function audit(adminId: string, entry: AuditEntry) {
  const { error } = await db.from("admin_audit_log").insert({
    admin_id: adminId,
    action: entry.action,
    target_type: entry.targetType ?? "",
    target_id: entry.targetId ?? "",
    reason: entry.reason ?? "",
    detail: entry.detail ?? {},
  });
  if (error) {
    console.error("audit entry not stored", error.message);
    throw new Error("The action could not be recorded in the audit log, so it was not carried out.");
  }
}

export function requestOrigin(): string {
  return new URL(getRequest().url).origin;
}

export function requestSummary(): { ip: string; device: string } {
  const headers = getRequest().headers;
  const ip = headers.get("cf-connecting-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return { ip, device: (headers.get("user-agent") ?? "unknown").slice(0, 200) };
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Ten single-use codes in the form XXXXX-XXXXX. */
export function newBackupCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length] ?? "A").join("");
    return `${chars.slice(0, 5)}-${chars.slice(5)}`;
  });
}

export function fail(what: string, message: string | undefined): never {
  console.error(what, message);
  throw new Error(what);
}
