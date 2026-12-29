import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { ActNow } from "@/components/site/ActNow";
import { CtaBand } from "@/components/site/CtaBand";
import { FaqList } from "@/components/site/FaqList";
import { MobileAppSection } from "@/components/site/MobileAppSection";
import { ProcessSteps } from "@/components/site/ProcessSteps";
import { RecoveryTrackRecord } from "@/components/site/RecoveryTrackRecord";
import { ScanCode } from "@/components/site/ScanCode";
import { ScamHero } from "@/components/site/ScamHero";
import { Section, SectionHeading } from "@/components/site/Section";
import { ServiceCards } from "@/components/site/ServiceCards";
import { VerifyBlock } from "@/components/site/VerifyBlock";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fundora Recovery — Clear next steps after a scam" },
      {
        name: "description",
        content:
          "Lost money to a scam? Over 389,000 successful recoveries across 44 U.S. states, 84 countries, and 4 continents, with a 91% recovery success rate.",
      },
      { property: "og:title", content: "Fundora Recovery — Clear next steps after a scam" },
      {
        property: "og:description",
        content:
          "We help fraud victims organise evidence, dispute transactions and report to the appropriate authorities—with a 91% recovery success rate across eligible cases.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="page-enter">
      {/* 1. Hero and scam chooser */}
      <ScamHero />

      {/* 2. Act now */}
      <ActNow />

      {/* 3. Services */}
      <Section id="services">
        <SectionHeading
          eyebrow="How we can help"
          title="What we can do, and what we cannot"
          intro="We would rather be clear about our limits now than disappoint you later."
        />
        <div className="mt-12">
          <ServiceCards />
        </div>
      </Section>

      {/* 4. Process */}
      <Section id="process" tone="navy">
        <SectionHeading
          onNavy
          eyebrow="How it works"
          title="Four steps, explained before you commit"
          intro="You decide at each step whether to continue."
        />
        <div className="mt-12">
          <ProcessSteps />
        </div>
      </Section>

      {/* 5. Verify us */}
      <Section id="verify" tone="mist">
        <SectionHeading
          eyebrow="Verify us"
          title="Check who we are before you share anything"
          intro="After a scam, caution is sensible. Use these details to check us independently."
        />
        <div className="mt-12">
          <VerifyBlock />
        </div>
      </Section>

      {/* 6. FAQ and final call to action */}
      <Section id="faq">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <SectionHeading eyebrow="FAQ" title="Straight answers" />
            <Link
              to="/faq"
              className="mt-6 inline-flex items-center gap-2 font-semibold text-teal-deep underline-offset-4 hover:underline"
            >
              See all questions <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <FaqList limit={5} />
        </div>
      </Section>
      {/* 7. Track record & recovery commitment */}
      <RecoveryTrackRecord />
      {/* 8. Mobile app (iOS & Android) */}
      <MobileAppSection />
      <CtaBand />
      {/* 8. Scan code to the site */}
      <ScanCode />
    </div>
  );
}
