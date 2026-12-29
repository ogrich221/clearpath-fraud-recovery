import type {
  AuditPage,
  CaseDetail,
  CaseRow,
  ComplaintRow,
  ConversationRow,
  DocumentRow,
  InvoiceRow,
  Overview,
  UserDetail,
  UserRow,
} from "./admin-types";

/** Made-up records for reviewing the design. Every name or number says it is a sample. */

const U1 = "00000000-0000-4000-9000-000000000001";
const U2 = "00000000-0000-4000-9000-000000000002";
const U3 = "00000000-0000-4000-9000-000000000003";
const C1 = "00000000-0000-4000-9000-000000000011";
const C2 = "00000000-0000-4000-9000-000000000012";

export const SAMPLE_USERS: UserRow[] = [
  { id: U1, full_name: "Sample Client One", email: "sample.one@example.com", country: "United States", phone: "+1 555 0101", status: "active", created_at: "2026-12-01T10:00:00Z" },
  { id: U2, full_name: "Sample Client Two", email: "sample.two@example.com", country: "Canada", phone: "+1 555 0102", status: "deletion_requested", created_at: "2026-12-06T14:30:00Z" },
  { id: U3, full_name: "Sample Client Three", email: "sample.three@example.com", country: "United Kingdom", phone: "+44 0000 000000", status: "suspended", created_at: "2026-12-12T09:15:00Z" },
];

export const SAMPLE_CASES: CaseRow[] = [
  { id: C1, reference: "FR-SAMPLE01", client_name: "Sample Client One", scam_type: "Investment or forex scam", status: "evidence_needed", amount_lost: 4200, currency: "USD", date_reported: "2026-12-01T10:05:00Z" },
  { id: C2, reference: "FR-SAMPLE02", client_name: "Sample Client Two", scam_type: "Romance scam", status: "submitted", amount_lost: 900, currency: "USD", date_reported: "2026-12-06T15:00:00Z" },
];

export const SAMPLE_DOCUMENTS: DocumentRow[] = [
  { id: "00000000-0000-4000-9000-000000000021", file_name: "payment-confirmation (sample).pdf", size_bytes: 184_320, created_at: "2026-12-03T11:20:00Z", client_name: "Sample Client One", case_id: C1, case_reference: "FR-SAMPLE01" },
  { id: "00000000-0000-4000-9000-000000000022", file_name: "chat-screenshot (sample).png", size_bytes: 912_000, created_at: "2026-12-03T11:24:00Z", client_name: "Sample Client One", case_id: C1, case_reference: "FR-SAMPLE01" },
];

export const SAMPLE_INVOICES: InvoiceRow[] = [
  { id: "00000000-0000-4000-9000-000000000031", case_id: C1, case_reference: "FR-SAMPLE01", client_name: "Sample Client One", kind: "invoice", number: "INV-SAMPLE-001", description: "Sample invoice: agreed fixed fee", amount: 150, currency: "USD", status: "paid", issued_on: "2026-12-02", due_on: "2026-12-16", paid_on: "2026-12-03", refunded_on: null, refund_reason: null },
  { id: "00000000-0000-4000-9000-000000000032", case_id: C1, case_reference: "FR-SAMPLE01", client_name: "Sample Client One", kind: "receipt", number: "RCT-SAMPLE-001", description: "Sample receipt for INV-SAMPLE-001", amount: 150, currency: "USD", status: "paid", issued_on: "2026-12-03", due_on: null, paid_on: "2026-12-03", refunded_on: null, refund_reason: null },
  { id: "00000000-0000-4000-9000-000000000033", case_id: C2, case_reference: "FR-SAMPLE02", client_name: "Sample Client Two", kind: "invoice", number: "INV-SAMPLE-002", description: "Sample invoice: refunded in full", amount: 80, currency: "USD", status: "refunded", issued_on: "2026-12-07", due_on: "2026-12-21", paid_on: "2026-12-08", refunded_on: "2026-12-15", refund_reason: "Sample reason: client withdrew before work started." },
];

export const SAMPLE_CONVERSATIONS: ConversationRow[] = [
  { case_id: C2, reference: "FR-SAMPLE02", client_name: "Sample Client Two", last_body: "Sample message: has anyone looked at my claim yet?", last_sender: "client", last_at: "2026-12-20T16:10:00Z" },
  { case_id: C1, reference: "FR-SAMPLE01", client_name: "Sample Client One", last_body: "Sample message: thank you, please upload the statements when you can.", last_sender: "officer", last_at: "2026-12-11T09:00:00Z" },
];

export const SAMPLE_COMPLAINTS: ComplaintRow[] = [
  { id: "00000000-0000-4000-9000-000000000041", reference: "CMP-SAMPLE1", complainant_name: "Sample Complainant", complainant_contact: "sample.complainant@example.com", received_on: "2026-12-18", due_on: "2027-01-15", summary: "Sample complaint: the client says a reply took longer than expected.", status: "open", resolution: null },
  { id: "00000000-0000-4000-9000-000000000042", reference: "CMP-SAMPLE2", complainant_name: "Sample Client Three", complainant_contact: "sample.three@example.com", received_on: "2026-12-02", due_on: "2026-12-30", summary: "Sample complaint: disagreement about an invoice.", status: "resolved", resolution: "Sample resolution: invoice explained in writing and accepted." },
];

export const SAMPLE_AUDIT: AuditPage = {
  rows: [
    { seq: 5, created_at: "2026-12-20T16:30:00Z", action: "data_exported", target_type: "export", target_id: "users", reason: "" },
    { seq: 4, created_at: "2026-12-15T10:00:00Z", action: "invoice_refunded", target_type: "invoice", target_id: "INV-SAMPLE-002", reason: "Sample reason: client withdrew before work started." },
    { seq: 3, created_at: "2026-12-12T09:20:00Z", action: "user_suspended", target_type: "user", target_id: U3, reason: "Sample reason: account details could not be verified." },
    { seq: 2, created_at: "2026-12-10T09:00:00Z", action: "case_status_changed", target_type: "case", target_id: "FR-SAMPLE01", reason: "Sample evidence: bank statements for November still missing." },
    { seq: 1, created_at: "2026-12-10T08:55:00Z", action: "admin_signed_in", target_type: "", target_id: "", reason: "" },
  ],
  total: 5,
  integrity: { ok: true, checked: 5, broken_at: null },
};

export const SAMPLE_OVERVIEW: Overview = {
  total_users: 3,
  pending_approvals: 0,
  pending_users: [],
  open_cases: 2,
  awaiting_action: 1,
  unanswered_messages: 1,
  open_complaints: 1,
  pending_deletions: 1,
  recent: SAMPLE_AUDIT.rows,
};

export function sampleUser(id: string): UserDetail {
  const row = SAMPLE_USERS.find((item) => item.id === id) ?? SAMPLE_USERS[0]!;
  return {
    ...row,
    last_sign_in_at: "2026-12-20T16:05:00Z",
    suspended_reason: row.status === "suspended" ? "Sample reason: account details could not be verified." : null,
    deletion_request_id: row.status === "deletion_requested" ? "00000000-0000-4000-9000-000000000051" : null,
    cases: SAMPLE_CASES.filter((item) => item.client_name === row.full_name),
  };
}

export function sampleCase(id: string): CaseDetail {
  const row = SAMPLE_CASES.find((item) => item.id === id) ?? SAMPLE_CASES[0]!;
  const first = row.id === C1;
  return {
    ...row,
    user_id: first ? U1 : U2,
    client_email: first ? "sample.one@example.com" : "sample.two@example.com",
    incident_date: "2026-11-18",
    summary: "Sample summary: payments were sent by bank transfer to a platform that later stopped responding.",
    officer_name: first ? "Sample Officer" : null,
    officer_role: first ? "Case officer (sample)" : null,
    agreed_fee: first ? "Sample fee: a fixed fee agreed in writing before any work starts." : null,
    tasks: first
      ? [
          { id: "00000000-0000-4000-9000-000000000061", title: "Upload your bank statements for November", detail: "Hide all but the last four digits of account numbers.", due_date: "2027-01-08", completed_at: null, kind: "document_request" },
          { id: "00000000-0000-4000-9000-000000000062", title: "Report the fraud to your bank", detail: null, due_date: "2026-12-05", completed_at: "2026-12-04T15:00:00Z", kind: "task" },
        ]
      : [],
    notes: first ? [{ id: "00000000-0000-4000-9000-000000000071", body: "Sample private note: bank reference requested by phone, awaiting letter.", created_at: "2026-12-09T13:00:00Z" }] : [],
    history: first
      ? [
          { id: "00000000-0000-4000-9000-000000000081", from_status: "under_review", to_status: "evidence_needed", evidence: "Sample evidence: bank statements for November still missing.", created_at: "2026-12-10T09:00:00Z" },
          { id: "00000000-0000-4000-9000-000000000082", from_status: "submitted", to_status: "under_review", evidence: "Sample evidence: claim read and identity document received.", created_at: "2026-12-02T10:00:00Z" },
        ]
      : [],
    messages: SAMPLE_CONVERSATIONS.filter((item) => item.case_id === row.id).map((item) => ({
      id: `${item.case_id}-m`,
      sender: item.last_sender,
      body: item.last_body,
      created_at: item.last_at,
    })),
    documents: SAMPLE_DOCUMENTS.filter((item) => item.case_id === row.id),
    invoices: SAMPLE_INVOICES.filter((item) => item.case_id === row.id),
  };
}
