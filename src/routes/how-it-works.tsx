import { createFileRoute } from "@tanstack/react-router";

import { ActNow } from "@/components/site/ActNow";
import { CtaBand } from "@/components/site/CtaBand";
import { PageHeader, Section, SectionHeading } from "@/components/site/Section";
import { ProcessSteps } from "@/components/site/ProcessSteps";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageHead(
      "How It Works",
      "Our four-step process, the documents to have ready and how long our work typically takes.",
    ),
  component: HowItWorksPage,
});

function HowItWorksPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="How it works"
        title="Four steps, explained before you commit."
        intro="What happens, what to have ready and how long our part takes. You decide at each step whether to continue."
      />
      <Section tone="navy" className="border-t border-navy-line">
        <SectionHeading onNavy title="The process" />
        <div className="mt-10">
          <ProcessSteps />
        </div>
      </Section>
      <ActNow />
      <CtaBand />
    </div>
  );
}
