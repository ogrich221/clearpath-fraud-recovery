import type { ServiceFeeState } from "./service-fee";

/** Shapes the admin dashboard reads. Shared by the server functions and the sample data. */

export type UserStatus = "active" | "pending_approval" | "suspended" | "invited" | "unconfirmed" | "deletion_requested";

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  pending_approval: "Pending approval",
  suspended: "Suspended",
  invited: "Invited",
  unconfirmed: "Email not confirmed",
  deletion_requested: "Deletion requested",
};

export interface AuditRow {
  seq: number;
  created_at: string;
  action: string;
  target_type: string;
  target_id: string;
  reason: string;
}

export interface Overview {
  total_users: number;
  pending_approvals: number;
  pending_users: UserRow[];
  open_cases: number;
  awaiting_action: number;
  unanswered_messages: number;
  open_complaints: number;
  pending_deletions: number;
  recent: AuditRow[];
}

export interface UserRow {
  id: string;
  full_name: string;
  email: string;
  country: string;
  phone: string;
  status: UserStatus;
  created_at: string;
  service_fee?: ServiceFeeState;
}

export interface CaseRow {
  id: string;
  reference: string;
  client_name: string;
  scam_type: string;
  status: string;
  amount_lost: number | null;
  currency: string;
  date_reported: string;
}

export interface UserDetail extends UserRow {
  last_sign_in_at: string | null;
  suspended_reason: string | null;
  deletion_request_id: string | null;
  cases: CaseRow[];
}

export interface TaskRow {
  id: string;
  title: string;
  detail: string | null;
  due_date: string | null;
  completed_at: string | null;
  kind: string;
}

export interface CaseDetail extends CaseRow {
  user_id: string;
  client_email: string;
  incident_date: string | null;
  summary: string;
  officer_name: string | null;
  officer_role: string | null;
  agreed_fee: string | null;
  tasks: TaskRow[];
  notes: { id: string; body: string; created_at: string }[];
  history: { id: string; from_status: string; to_status: string; evidence: string; created_at: string }[];
  messages: { id: string; sender: string; body: string; created_at: string }[];
  documents: DocumentRow[];
  invoices: InvoiceRow[];
}

export interface DocumentRow {
  id: string;
  file_name: string;
  size_bytes: number;
  created_at: string;
  client_name: string;
  case_id: string | null;
  case_reference: string | null;
}

export interface ConversationRow {
  case_id: string;
  reference: string;
  client_name: string;
  last_body: string;
  last_sender: string;
  last_at: string;
}

export interface InvoiceRow {
  id: string;
  case_id: string;
  case_reference: string;
  client_name: string;
  kind: string;
  number: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  issued_on: string;
  due_on: string | null;
  paid_on: string | null;
  refunded_on: string | null;
  refund_reason: string | null;
}

export interface ComplaintRow {
  id: string;
  reference: string;
  complainant_name: string;
  complainant_contact: string;
  received_on: string;
  due_on: string | null;
  summary: string;
  status: string;
  resolution: string | null;
}

export interface AuditPage {
  rows: AuditRow[];
  total: number;
  integrity: { ok: boolean; checked: number; broken_at: number | null };
}

export interface Paged<T> {
  rows: T[];
  total: number;
}

export const PAGE_SIZE = 25;

export const AUDIT_LABELS: Record<string, string> = {
  admin_signed_in: "Administrator signed in",
  user_edited: "Client details edited",
  user_invited: "Client invited",
  user_approved: "Client account approved",
  user_suspended: "Client suspended",
  user_reactivated: "Client reactivated",
  password_reset_sent: "Password reset link sent",
  deletion_approved: "Deletion request approved — account deleted",
  deletion_declined: "Deletion request declined",
  case_status_changed: "Case status changed",
  case_details_updated: "Case officer or agreed fee updated",
  task_set: "Task set",
  documents_requested: "Documents requested",
  task_updated: "Task updated",
  note_added: "Private note added",
  message_sent: "Message sent to client",
  document_opened: "Client document opened",
  invoice_issued: "Invoice issued",
  invoice_paid: "Invoice marked paid, receipt issued",
  invoice_refunded: "Refund recorded",
  invoice_cancelled: "Invoice cancelled",
  service_fee_added: "Service fee added",
  service_fee_deducted: "Service fee deducted",
  complaint_logged: "Complaint logged",
  complaint_updated: "Complaint updated",
  data_exported: "Data exported",
  backup_codes_generated: "Backup codes generated",
  backup_code_used: "Backup code used — authenticator reset",
  backup_code_rejected: "Backup code rejected",
};

export function auditLabel(action: string): string {
  if (action.endsWith("_failed")) {
    const base = action.slice(0, -"_failed".length);
    return `${AUDIT_LABELS[base] ?? base} — did not complete`;
  }
  return AUDIT_LABELS[action] ?? action;
}
