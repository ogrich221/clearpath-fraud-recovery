import { createFileRoute } from "@tanstack/react-router";

import { CtaBand } from "@/components/site/CtaBand";
import { PageHeader, Section } from "@/components/site/Section";
import { ServiceCards } from "@/components/site/ServiceCards";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/services")({
  head: () =>
    pageHead(
      "Services",
      "Help with bank fraud, card disputes, crypto scams, investment and forex scams, impersonation scams, and romance scams — with clear limits on what we can and cannot do.",
    ),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Services"
        title="What we can do, and what we cannot."
        intro="For each type of scam, here is the help we offer and where our limits are. Recovery is never guaranteed."
      />
      <Section>
        <ServiceCards />
      </Section>
      <CtaBand />
    </div>
  );
}
