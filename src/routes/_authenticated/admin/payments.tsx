import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminTitle, Badge, Card, DataState, Empty, ExportButton, Pager, ReasonDialog, inputClass, tableWrap } from "@/components/admin/ui";
import { ServiceFeeCard } from "@/components/admin/ServiceFeeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv, useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_CASES, SAMPLE_INVOICES, SAMPLE_USERS } from "@/lib/admin-sample";
import type { InvoiceRow } from "@/lib/admin-types";
import { adminCreateInvoice, adminExport, adminInvoiceAction, adminListCases, adminListInvoices, adminListUsers } from "@/lib/admin.functions";
import { CURRENCIES } from "@/lib/claim-schema";
import { formatDate, formatMoney } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/payments")({
  head: () => ({ meta: [{ title: "Payments | Fundora Recovery admin" }] }),
  component: PaymentsPage,
});

const STATUS: Record<string, { label: string; tone: "good" | "warn" | "bad" | "plain" }> = {
  due: { label: "Due", tone: "warn" },
  paid: { label: "Paid", tone: "good" },
  refunded: { label: "Refunded", tone: "plain" },
  cancelled: { label: "Cancelled", tone: "plain" },
};

function PaymentsPage() {
  const [page, setPage] = useState(0);
  const load = useServerFn(adminListInvoices);
  const loadUsers = useServerFn(adminListUsers);
  const exportRows = useServerFn(adminExport);
  const act = useServerFn(adminInvoiceAction);
  const { run, busy } = useAdminAction();
  const query = useAdminQuery(["invoices", page], () => load({ data: { page } }), () => ({ rows: SAMPLE_INVOICES, total: SAMPLE_INVOICES.length }));
  const usersQuery = useAdminQuery(
    ["users", "", "", 0],
    () => loadUsers({ data: { search: "", status: "", page: 0 } }),
    () => ({ rows: SAMPLE_USERS, total: SAMPLE_USERS.length }),
  );

  const action = (invoice: InvoiceRow, name: "mark_paid" | "refund" | "cancel", done: string) => (reason: string) =>
    run(() => act({ data: { invoiceId: invoice.id, action: name, reason } }), done);

  return (
    <>
      <AdminTitle
        title="Payments"
        intro="Agreed fees are set on each case. Invoices, receipts and refunds are recorded here."
        actions={
          <ExportButton
            busy={busy}
            onExport={() =>
              void run(async () => {
                const { rows } = await exportRows({ data: { kind: "payments" } });
                downloadCsv("fundora-payments.csv", rows);
              }, "Export recorded in the audit log.")
            }
          />
        }
      />
      <div
        role="note"
        className="mb-6 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground"
      >
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-5" />
        <p>
          <strong>Fees only.</strong> There is no “recovered funds” balance to edit, and no withdrawal or “release”
          fee can be issued. An invoice needs an agreed fee recorded on the case first.
        </p>
      </div>

      <div className="space-y-6">
        <ServiceFeeCard users={usersQuery.data?.rows ?? []} />
        <NewInvoice />
        <DataState query={query}>
          {(data) =>
            data.rows.length === 0 ? (
              <Empty title="No invoices or receipts yet" body="Issue the first invoice above once a fee has been agreed in writing." />
            ) : (
              <>
                <div className={tableWrap}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Number</TableHead>
                        <TableHead>Client and case</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Dates</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.rows.map((row) => {
                        const status = STATUS[row.status] ?? { label: row.status, tone: "plain" as const };
                        return (
                          <TableRow key={row.id}>
                            <TableCell>
                              <span className="font-semibold">{row.number}</span>
                              <span className="block text-sm text-muted-foreground">{row.kind === "receipt" ? "Receipt" : "Invoice"}</span>
                            </TableCell>
                            <TableCell>
                              {row.client_name}
                              <Link to="/admin/cases/$caseId" params={{ caseId: row.case_id }} className="block text-sm font-semibold text-teal-deep underline-offset-4 hover:underline">
                                {row.case_reference}
                              </Link>
                            </TableCell>
                            <TableCell className="whitespace-nowrap font-medium">{formatMoney(row.amount, row.currency)}</TableCell>
                            <TableCell>
                              <Badge tone={status.tone}>{status.label}</Badge>
                              {row.refund_reason ? <span className="mt-1 block max-w-52 text-sm text-muted-foreground">{row.refund_reason}</span> : null}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-sm">
                              Issued {formatDate(row.issued_on)}
                              {row.due_on ? <span className="block">Due {formatDate(row.due_on)}</span> : null}
                              {row.paid_on ? <span className="block">Paid {formatDate(row.paid_on)}</span> : null}
                              {row.refunded_on ? <span className="block">Refunded {formatDate(row.refunded_on)}</span> : null}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap justify-end gap-2">
                                {row.kind === "invoice" && row.status === "due" ? (
                                  <>
                                    <ReasonDialog
                                      trigger="Mark paid"
                                      title={`Mark ${row.number} as paid?`}
                                      description="A receipt is issued to the client. Record how the payment was confirmed."
                                      reasonLabel="How the payment was confirmed"
                                      confirmLabel="Mark paid"
                                      onConfirm={action(row, "mark_paid", "Invoice marked paid and receipt issued.")}
                                    />
                                    <ReasonDialog
                                      trigger="Cancel"
                                      title={`Cancel ${row.number}?`}
                                      description="The client will see this invoice as cancelled and owes nothing on it."
                                      confirmLabel="Cancel invoice"
                                      onConfirm={action(row, "cancel", "Invoice cancelled.")}
                                    />
                                  </>
                                ) : null}
                                {row.kind === "invoice" && row.status === "paid" ? (
                                  <ReasonDialog
                                    trigger="Record refund"
                                    title={`Record a refund for ${row.number}?`}
                                    description="This records that the full amount was returned to the client. It does not move money — make the refund through your payment provider first."
                                    confirmLabel="Record refund"
                                    confirmWord="REFUND"
                                    onConfirm={action(row, "refund", "Refund recorded.")}
                                  />
                                ) : null}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                <Pager page={page} total={data.total} onPage={setPage} />
              </>
            )
          }
        </DataState>
      </div>
    </>
  );
}

function NewInvoice() {
  const { isSample } = useAdmin();
  const loadCases = useServerFn(adminListCases);
  const create = useServerFn(adminCreateInvoice);
  const { run, busy } = useAdminAction();
  const cases = useAdminQuery(
    ["cases", "", "", 0],
    () => loadCases({ data: { search: "", status: "", page: 0 } }),
    () => ({ rows: SAMPLE_CASES, total: SAMPLE_CASES.length }),
  );
  const [caseId, setCaseId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("USD");
  const [dueOn, setDueOn] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const done = await run(
      () => create({ data: { caseId, description, amount: Number(amount), currency, dueOn } }),
      "Invoice issued.",
    );
    if (done) {
      setDescription("");
      setAmount("");
      setDueOn("");
    }
  }

  return (
    <Card title="Issue an invoice" description="Only for a fee the client has agreed to in writing.">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.6fr_0.8fr_0.7fr_0.9fr_auto] lg:items-end">
        <div>
          <Label htmlFor="invoice-case" className="font-semibold">
            Case
          </Label>
          <Select value={caseId} onValueChange={setCaseId}>
            <SelectTrigger id="invoice-case" className={`${inputClass} mt-2 w-full`}>
              <SelectValue placeholder={cases.isPending ? "Loading…" : "Choose a case"} />
            </SelectTrigger>
            <SelectContent>
              {(cases.data?.rows ?? []).map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.reference} · {item.client_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="invoice-description" className="font-semibold">
            What it is for
          </Label>
          <Input id="invoice-description" required maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="invoice-amount" className="font-semibold">
            Amount
          </Label>
          <Input id="invoice-amount" required inputMode="decimal" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="invoice-currency" className="font-semibold">
            Currency
          </Label>
          <Select value={currency} onValueChange={(value) => setCurrency(value as (typeof CURRENCIES)[number])}>
            <SelectTrigger id="invoice-currency" className={`${inputClass} mt-2 w-full`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((code) => (
                <SelectItem key={code} value={code}>
                  {code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="invoice-due" className="font-semibold">
            Due date
          </Label>
          <Input id="invoice-due" type="date" required value={dueOn} onChange={(e) => setDueOn(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy || !caseId}>
          Issue invoice
        </Button>
      </form>
    </Card>
  );
}
