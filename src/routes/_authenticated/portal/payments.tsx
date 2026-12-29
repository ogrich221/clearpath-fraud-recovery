import { createFileRoute } from "@tanstack/react-router";
import { ReceiptText, ShieldAlert, Wallet } from "lucide-react";

import { EmptyState, PageTitle, Panel } from "@/components/portal/ui";
import { Missing } from "@/components/site/Missing";
import { usePortal } from "@/hooks/use-portal";
import { formatDate, formatMoney, type CaseInvoice } from "@/lib/portal-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/portal/payments")({
  head: () => ({ meta: [{ title: "Payments | Fundora Recovery client area" }] }),
  component: Payments,
});

const STATUS_LABELS: Record<string, string> = {
  due: "Due",
  paid: "Paid",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function Payments() {
  const { data } = usePortal();
  const invoices = data.invoices.filter((item) => item.kind === "invoice");
  const receipts = data.invoices.filter((item) => item.kind === "receipt");

  return (
    <>
      <PageTitle title="Payments" intro="Your agreed fee, invoices and receipts, in one place." />
      <div className="space-y-6">
        <div
          role="note"
          className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-5" />
          <p>
            <strong>We will never ask you to pay to “release” recovered money.</strong> The only amounts you owe us
            are the invoices listed on this page. If anyone asks for another payment in our name, do not pay and
            tell us.
          </p>
        </div>

        <Panel title="Agreed fee" description="Fees are agreed in writing, case by case, before any paid work starts.">
          {data.caseRecord?.agreed_fee ? (
            <p className="whitespace-pre-wrap break-words font-medium">{data.caseRecord.agreed_fee}</p>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No fee has been agreed"
              body="You owe nothing at this point. If a fee is proposed, it will be shown here for you to read before you decide."
            />
          )}
        </Panel>

        <Panel title="Invoices">
          <InvoiceList
            items={invoices}
            emptyTitle="No invoices"
            emptyBody="Invoices issued to you will be listed here with their due dates."
          />
        </Panel>

        <Panel title="Receipts">
          <InvoiceList
            items={receipts}
            emptyTitle="No receipts"
            emptyBody="A receipt appears here for every payment we receive from you."
          />
        </Panel>

        <Panel title="Refund terms">
          <Missing block label="Exact refund terms" />
          <p className="mt-3 text-[0.95rem] text-muted-foreground">
            Ask for the refund terms in writing before you agree to any fee.
          </p>
        </Panel>
      </div>
    </>
  );
}

function InvoiceList({
  items,
  emptyTitle,
  emptyBody,
}: {
  items: CaseInvoice[];
  emptyTitle: string;
  emptyBody: string;
}) {
  if (items.length === 0) return <EmptyState icon={ReceiptText} title={emptyTitle} body={emptyBody} />;
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.id} className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="font-semibold">{item.number}</p>
            <p className="break-words text-[0.95rem] text-muted-foreground">{item.description}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Issued {formatDate(item.issued_on)}
              {item.kind === "invoice" && item.due_on ? ` · Due ${formatDate(item.due_on)}` : ""}
              {item.paid_on ? ` · Paid ${formatDate(item.paid_on)}` : ""}
              {item.refunded_on ? ` · Refunded ${formatDate(item.refunded_on)}` : ""}
            </p>
            {item.status === "refunded" && item.refund_reason ? (
              <p className="mt-1 break-words text-sm text-muted-foreground">Refund note: {item.refund_reason}</p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <p className="font-display text-lg font-semibold">{formatMoney(item.amount, item.currency)}</p>
            <p
              className={cn(
                "mt-1 inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold",
                item.status === "due" ? "bg-notice text-notice-foreground" : "bg-mist text-foreground",
              )}
            >
              {STATUS_LABELS[item.status] ?? item.status}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
