import { createFileRoute } from "@tanstack/react-router";

import { CaseSummary, NextSteps, ProgressTracker } from "@/components/portal/CaseParts";
import { ClaimForm } from "@/components/portal/ClaimForm";
import { PageTitle, Panel } from "@/components/portal/ui";
import { usePortal } from "@/hooks/use-portal";
import { formatDate } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/portal/case")({
  head: () => ({ meta: [{ title: "My Case | Fundora Recovery client area" }] }),
  component: MyCase,
});

function MyCase() {
  const { data } = usePortal();
  const record = data.caseRecord;

  if (!record) {
    return (
      <>
        <PageTitle
          title="My Case"
          intro="Tell us what happened. A case officer will read it and reply in Messages."
        />
        <Panel title="Submit your claim" description="You can upload supporting documents after you submit.">
          <ClaimForm />
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageTitle title="My Case" intro={`Reference ${record.reference}`} />
      <div className="space-y-6">
        <Panel title="Case summary">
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
        <Panel
          title="What you told us"
          description={`Incident date: ${formatDate(record.incident_date)}. To correct anything, message your case officer.`}
        >
          <p className="whitespace-pre-wrap break-words">{record.summary}</p>
        </Panel>
      </div>
    </>
  );
}
