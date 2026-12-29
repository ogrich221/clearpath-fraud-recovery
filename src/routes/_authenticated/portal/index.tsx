import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  ClipboardList,
  FilePlus2,
  FileText,
  FolderOpen,
  MessageSquare,
  ReceiptText,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { CaseSummary, NextSteps, ProgressTracker } from "@/components/portal/CaseParts";
import { ProfileHeader } from "@/components/portal/ProfileHeader";
import { EmptyState, PageTitle, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/hooks/use-portal";
import { useServiceFee } from "@/hooks/use-service-fee";
import { statusLabel } from "@/lib/claim-schema";
import { formatDateTime, formatMoney } from "@/lib/portal-data";
import { replyWaiting, teamUpdates, type TeamUpdate } from "@/lib/portal-updates";

export const Route = createFileRoute("/_authenticated/portal/")({
  head: () => ({ meta: [{ title: "Overview | Fundora Recovery client area" }] }),
  component: Overview,
});

type QuickLinkProps = {
  to: "/portal/case" | "/portal/documents" | "/portal/messages" | "/portal/payments";
  icon: LucideIcon;
  label: string;
  detail: string;
};

function QuickLink({ to, icon: Icon, label, detail }: QuickLinkProps) {
  return (
    <Link
      to={to}
      className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-colors duration-200 hover:border-teal-deep"
    >
      <span className="grid size-11 shrink-0 place-content-center rounded-xl bg-teal-wash text-teal-deep">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">{label}</span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </span>
      <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-teal-deep transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

const UPDATE_ICONS: Record<TeamUpdate["kind"], LucideIcon> = {
  message: MessageSquare,
  step: ClipboardList,
  invoice: ReceiptText,
  receipt: ReceiptText,
};

function LatestUpdates({ updates }: { updates: TeamUpdate[] }) {
  if (updates.length === 0) {
    return (
      <EmptyState
        icon={BellRing}
        title="No updates yet"
        body="Messages, requests and invoices from our team will be listed here as soon as they are recorded."
      />
    );
  }
  return (
    <ul className="divide-y">
      {updates.map((update) => {
        const Icon = UPDATE_ICONS[update.kind];
        return (
          <li key={update.id} className="py-3.5 first:pt-0 last:pb-0">
            <Link to={update.to} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <span className="grid size-10 shrink-0 place-content-center rounded-full bg-teal-wash text-teal-deep">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold underline-offset-4 group-hover:underline">{update.title}</span>
                <span className="block truncate text-[0.95rem] text-muted-foreground">{update.detail}</span>
                <span className="block text-sm text-muted-foreground">{formatDateTime(update.at)}</span>
              </span>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-teal-deep" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Overview() {
  const { data } = usePortal();
  const { serviceFee } = useServiceFee();
  const record = data.caseRecord;
  const firstName = data.profile?.full_name.trim().split(/\s+/)[0];

  return (
    <>
      <PageTitle
        title={firstName ? `Welcome, ${firstName}` : "Overview"}
        intro="Your case, next steps and latest records in one place."
      />
      <div className="space-y-6">
        <ProfileHeader />

        <nav aria-label="Quick links" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <QuickLink
            to="/portal/case"
            icon={FileText}
            label="My case"
            detail={record ? statusLabel(record.status) : "Submit your claim"}
          />
          <QuickLink
            to="/portal/documents"
            icon={FolderOpen}
            label="Documents"
            detail={`${data.documents.length} ${data.documents.length === 1 ? "file" : "files"}`}
          />
          <QuickLink
            to="/portal/messages"
            icon={MessageSquare}
            label="Messages"
            detail={
              replyWaiting(data.messages)
                ? "New reply from your case officer"
                : `${data.messages.length} ${data.messages.length === 1 ? "message" : "messages"}`
            }
          />
          <QuickLink
            to="/portal/payments"
            icon={Wallet}
            label="Fee for services"
            detail={
              serviceFee.balance > 0
                ? `${formatMoney(serviceFee.balance, serviceFee.currency)} due`
                : "Settled ($0.00)"
            }
          />
        </nav>

        {record ? (
          <>
            <Panel
              title="Case summary"
              action={
                <Link
                  to="/portal/case"
                  className="inline-flex items-center gap-1.5 font-semibold text-teal-deep underline-offset-4 hover:underline"
                >
                  Open my case <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              }
            >
              <CaseSummary record={record} />
            </Panel>
            <Panel title="Latest from our team" description="The most recent things our team has recorded on your case.">
              <LatestUpdates updates={teamUpdates(data)} />
            </Panel>
            <Panel
              title="Progress"
              description="A stage is marked done only when your case officer has moved your case past it."
            >
              <ProgressTracker status={record.status} />
            </Panel>
            <Panel title="Next steps" description="What you need to do, and by when.">
              <NextSteps steps={data.steps} />
            </Panel>
          </>
        ) : (
          <Panel title="Your case">
            <EmptyState
              icon={FilePlus2}
              title="You have not submitted a claim yet"
              body="Tell us what happened so a case officer can review it. It takes a few minutes, and you can gather documents afterwards."
              action={
                <Button asChild variant="cta" size="xl">
                  <Link to="/portal/case">
                    Submit my claim <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              }
            />
          </Panel>
        )}
      </div>
    </>
  );
}
