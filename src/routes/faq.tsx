import { createFileRoute } from "@tanstack/react-router";

import { CtaBand } from "@/components/site/CtaBand";
import { FaqList } from "@/components/site/FaqList";
import { PageHeader, Section } from "@/components/site/Section";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  head: () =>
    pageHead(
      "FAQ",
      "Straight answers about guarantees, fees, what we ask for, how long it takes and how to check we are genuine.",
    ),
  component: FaqPage,
});

function FaqPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="FAQ"
        title="Straight answers."
        intro="The questions people most often ask us, answered plainly."
      />
      <Section>
        <div className="mx-auto max-w-3xl">
          <FaqList />
        </div>
      </Section>
      <CtaBand />
    </div>
  );
}
