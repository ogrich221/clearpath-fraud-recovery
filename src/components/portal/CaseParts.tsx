import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, Check, CircleCheck, ClipboardList, FileUp } from "lucide-react";

import { CASE_STATUSES, statusLabel } from "@/lib/claim-schema";
import { formatDate, formatMoney, type CaseRecord, type CaseStep } from "@/lib/portal-data";
import { cn } from "@/lib/utils";

import { EmptyState } from "./ui";

export function CaseSummary({ record }: { record: CaseRecord }) {
  const rows = [
    { label: "Reference number", value: record.reference },
    { label: "Scam type", value: record.scam_type },
    { label: "Date reported", value: formatDate(record.date_reported) },
    { label: "Approximate amount lost", value: formatMoney(record.amount_lost, record.currency) },
    { label: "Current status", value: statusLabel(record.status) },
  ];
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-sm font-medium text-muted-foreground">{row.label}</dt>
          <dd className="mt-1 break-words font-semibold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Shows where the case is. Stages are only marked done when the team has moved the case past them. */
export function ProgressTracker({ status }: { status: string }) {
  const current = Math.max(
    0,
    CASE_STATUSES.findIndex((item) => item.value === status),
  );
  return (
    <ol aria-label="Case progress" className="grid gap-0 lg:grid-cols-6 lg:gap-2">
      {CASE_STATUSES.map((stage, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={stage.value}
            {...(active ? { "aria-current": "step" as const } : {})}
            className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 pb-6 last:pb-0 lg:block lg:pb-0"
          >
            {/* connector */}
            {index < CASE_STATUSES.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-[0.95rem] top-8 h-[calc(100%-2rem)] w-0.5 lg:left-8 lg:top-[0.95rem] lg:h-0.5 lg:w-[calc(100%-1.5rem)]",
                  done ? "bg-teal-deep" : "bg-border",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 grid size-8 place-content-center rounded-full border-2 text-sm font-bold",
                done && "border-teal-deep bg-teal-deep text-on-navy",
                active && "border-navy bg-navy text-on-navy",
                !done && !active && "border-border bg-card text-muted-foreground",
              )}
            >
              {done ? <Check aria-hidden="true" className="size-4" /> : index + 1}
            </span>
            <span className="lg:mt-3 lg:block">
              <span className={cn("block text-[0.95rem] leading-snug", active ? "font-bold" : "font-medium", !done && !active && "text-muted-foreground")}>
                {stage.label}
              </span>
              <span className="block text-sm text-muted-foreground">
                {done ? "Done" : active ? "Current stage" : "Not started"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function NextSteps({ steps }: { steps: CaseStep[] }) {
  if (steps.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Nothing for you to do right now"
        body="When your case officer needs something from you, it will appear here with a deadline."
      />
    );
  }
  return (
    <ul className="divide-y">
      {steps.map((step) => {
        const done = step.completed_at !== null;
        const wantsDocuments = step.kind === "document_request";
        const overdue = !done && step.due_date !== null && step.due_date < new Date().toISOString().slice(0, 10);
        return (
          <li key={step.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4 first:pt-0 last:pb-0">
            {done ? (
              <CircleCheck aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
            ) : wantsDocuments ? (
              <FileUp aria-hidden="true" className="mt-0.5 size-5 text-navy" />
            ) : (
              <CalendarClock aria-hidden="true" className="mt-0.5 size-5 text-navy" />
            )}
            <div className="min-w-0">
              {wantsDocuments ? (
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-deep">Document request</p>
              ) : null}
              <p className={cn("font-semibold", done && "text-muted-foreground line-through")}>{step.title}</p>
              {step.detail ? <p className="mt-1 text-[0.95rem] text-muted-foreground">{step.detail}</p> : null}
              <p className={cn("mt-1.5 text-sm font-medium", overdue && "text-destructive")}>
                {done
                  ? `Completed ${formatDate(step.completed_at)}`
                  : step.due_date
                    ? `${overdue ? "Was due" : "Due by"} ${formatDate(step.due_date)}`
                    : "No deadline set"}
              </p>
              {wantsDocuments && !done ? (
                <Link
                  to="/portal/documents"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-deep underline-offset-4 hover:underline"
                >
                  Upload in Documents <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
