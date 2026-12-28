import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, FilePlus2 } from "lucide-react";

import { CaseSummary, NextSteps, ProgressTracker } from "@/components/portal/CaseParts";
import { ProfileHeader } from "@/components/portal/ProfileHeader";
import { EmptyState, PageTitle, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/hooks/use-portal";

export const Route = createFileRoute("/_authenticated/portal/")({
  head: () => ({ meta: [{ title: "Overview | Fundora Recovery client area" }] }),
  component: Overview,
});

function Overview() {
  const { data } = usePortal();
  const record = data.caseRecord;

  return (
    <>
      <PageTitle title="Overview" intro="Where your case stands, and what is needed from you next." />
      <div className="space-y-6">
        <ProfileHeader />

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
