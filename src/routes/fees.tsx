import { createFileRoute } from "@tanstack/react-router";

import { CtaBand } from "@/components/site/CtaBand";
import { FeesBlock } from "@/components/site/FeesBlock";
import { PageHeader, Section } from "@/components/site/Section";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/fees")({
  head: () =>
    pageHead(
      "Fees",
      "Fees are agreed with our team case by case, depending on how complex the investigation is. Recovery is never guaranteed.",
    ),
  component: FeesPage,
});

function FeesPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Fees"
        title="Agreed with you, case by case."
        intro="There is no fixed price list. What you pay depends on how complex your case is, and it is discussed with our team."
      />
      <Section>
        <FeesBlock />
      </Section>
      <CtaBand />
    </div>
  );
}
