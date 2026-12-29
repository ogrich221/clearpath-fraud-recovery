import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Minus, Plus, ReceiptText, ShieldAlert, Wallet } from "lucide-react";
import { useEffect, useState } from "react";

import { EmptyState, PageTitle, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatDateTime, formatMoney, type CaseInvoice } from "@/lib/portal-data";
import { EMPTY_SERVICE_FEE, parseServiceFee, type ServiceFeeState } from "@/lib/service-fee";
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
  const { data, isSample } = usePortal();
  const [serviceFee, setServiceFee] = useState<ServiceFeeState>(EMPTY_SERVICE_FEE);
  const invoices = data.invoices.filter((item) => item.kind === "invoice");
  const receipts = data.invoices.filter((item) => item.kind === "receipt");

  useEffect(() => {
    if (isSample) {
      setServiceFee({
        balance: 150,
        currency: "USD",
        updated_at: "2026-12-29T10:00:00Z",
        entries: [
          {
            id: "sample-fee-1",
            operation: "add",
            amount: 150,
            currency: "USD",
            description: "Fee for services",
            created_at: "2026-12-29T10:00:00Z",
            balance_after: 150,
          },
        ],
      });
      return;
    }
    void supabase.auth.getUser().then(({ data: authData }) => {
      const raw = authData.user?.app_metadata?.["service_fee"];
      setServiceFee(parseServiceFee(raw));
    });
  }, [isSample, data]);

  return (
    <>
      <PageTitle title="Payments" intro="Your fee for services, agreed fee, invoices and receipts, in one place." />
      <div className="space-y-6">
        <div
          role="note"
          className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground"
        >
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-5" />
          <p>
            <strong>Transparent service fees only.</strong> The only amounts due are the official{" "}
            <strong>Fee for services</strong> balance and invoices listed on this page. Never send
            payments outside our official instructions.
          </p>
        </div>

        <Panel
          title="Fee for services"
          description="Your current consultancy and case-preparation service fee, updated directly by our team."
          action={
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold",
                serviceFee.balance > 0
                  ? "bg-notice text-notice-foreground"
                  : "bg-teal-wash text-teal-deep",
              )}
            >
              {serviceFee.balance > 0 ? "Payment due" : "Settled ($0.00)"}
            </span>
          }
        >
          <div className="flex flex-col justify-between gap-4 rounded-xl bg-mist p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                <Wallet aria-hidden="true" className="size-6" />
              </span>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Fee for services</p>
                <p className="font-display text-3xl font-bold tracking-tight text-foreground">
                  {formatMoney(serviceFee.balance, serviceFee.currency)}
                </p>
              </div>
            </div>
            {serviceFee.balance > 0 ? (
              <Button asChild variant="cta" size="lg">
                <Link to="/portal/messages">
                  Message case officer to pay <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : null}
          </div>

          {serviceFee.entries.length > 0 ? (
            <div className="mt-5">
              <p className="text-sm font-semibold text-foreground">Fee breakdown</p>
              <ul className="mt-2 divide-y rounded-xl border bg-card px-4">
                {serviceFee.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-content-center rounded-full",
                          entry.operation === "add"
                            ? "bg-notice text-notice-foreground"
                            : "bg-teal-wash text-teal-deep",
                        )}
                      >
                        {entry.operation === "add" ? (
                          <Plus aria-hidden="true" className="size-3.5" />
                        ) : (
                          <Minus aria-hidden="true" className="size-3.5" />
                        )}
                      </span>
                      <div>
                        <p className="font-medium text-foreground">{entry.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(entry.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          "font-semibold",
                          entry.operation === "add" ? "text-foreground" : "text-teal-deep",
                        )}
                      >
                        {entry.operation === "add" ? "+" : "−"}
                        {formatMoney(entry.amount, entry.currency)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Balance: {formatMoney(entry.balance_after, entry.currency)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>

        <Panel title="Agreed fee" description="Fees are agreed in writing, case by case, before any paid work starts.">
          {data.caseRecord?.agreed_fee ? (
            <p className="whitespace-pre-wrap break-words font-medium">{data.caseRecord.agreed_fee}</p>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No separate case agreement recorded"
              body="Any written case-specific fee agreement will also appear here alongside your Fee for services."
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

        <Panel title="Service fee & refund terms">
          <p className="text-[0.95rem] leading-relaxed text-muted-foreground">
            All consultancy and forensic case-preparation fees are communicated transparently before
            work begins. Where a fee credit or reduction is applied by our team, it is reflected
            immediately in your <strong>Fee for services</strong> balance above. If you have any
            questions about an assessment or refund request, message your case officer directly.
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
