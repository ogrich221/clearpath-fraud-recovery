import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, FilePlus2, FileText, FolderOpen, MessageSquare, type LucideIcon } from "lucide-react";

import { CaseSummary, NextSteps, ProgressTracker } from "@/components/portal/CaseParts";
import { ProfileHeader } from "@/components/portal/ProfileHeader";
import { EmptyState, PageTitle, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/hooks/use-portal";
import { statusLabel } from "@/lib/claim-schema";

export const Route = createFileRoute("/_authenticated/portal/")({
  head: () => ({ meta: [{ title: "Overview | Fundora Recovery client area" }] }),
  component: Overview,
});

type QuickLinkProps = {
  to: "/portal/case" | "/portal/documents" | "/portal/messages";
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

function Overview() {
  const { data } = usePortal();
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

        <nav aria-label="Quick links" className="grid gap-4 sm:grid-cols-3">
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
            detail={`${data.messages.length} ${data.messages.length === 1 ? "message" : "messages"}`}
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
