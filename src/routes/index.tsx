import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, X } from "lucide-react";

import { ActNow } from "@/components/site/ActNow";
import { CtaBand } from "@/components/site/CtaBand";
import { FaqList } from "@/components/site/FaqList";
import { FeesBlock } from "@/components/site/FeesBlock";
import { ProcessSteps } from "@/components/site/ProcessSteps";
import { Section, SectionHeading } from "@/components/site/Section";
import { ServiceCards } from "@/components/site/ServiceCards";
import { VerifyBlock } from "@/components/site/VerifyBlock";
import { Button } from "@/components/ui/button";
import { NEVER_ASK } from "@/content/site";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fundora Recovery — Clear next steps after a scam" },
      {
        name: "description",
        content:
          "Lost money to a scam? We help you organise your evidence and pursue the right channels. Recovery is never guaranteed.",
      },
      { property: "og:title", content: "Fundora Recovery — Clear next steps after a scam" },
      {
        property: "og:description",
        content:
          "We help fraud victims organise evidence, dispute transactions and report to the appropriate authorities. Recovery is never guaranteed.",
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
      {/* 1. Hero */}
      <section className="surface-navy hero-backdrop">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-20">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-teal">
              Fraud evidence and dispute consultancy
            </p>
            <h1 className="text-4xl font-semibold sm:text-5xl lg:text-[3.5rem]">
              Lost money to a scam? Take the next step with clarity.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-on-navy-muted sm:text-xl">
              We help you organise your evidence and pursue the right channels. Recovery is never guaranteed.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button asChild variant="cta" size="xl">
                <Link to="/contact">
                  Request a Consultation <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline-on-navy" size="xl">
                <a href="#act-now">
                  What to do right now <ArrowDown aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>

          <aside
            aria-labelledby="never-ask-heading"
            className="rounded-2xl border border-navy-line bg-navy-soft p-7 sm:p-8"
          >
            <h2 id="never-ask-heading" className="text-xl font-semibold">
              We will never ask you for
            </h2>
            <ul className="mt-5 space-y-3">
              {NEVER_ASK.map((item) => (
                <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                  <span className="grid size-6 place-content-center rounded-full bg-on-navy/10 text-teal">
                    <X aria-hidden="true" className="size-3.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-navy-line pt-5 text-[0.95rem] text-on-navy-muted">
              If anyone asks for these in our name, stop and do not share them.
            </p>
          </aside>
        </div>
      </section>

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

      {/* 5. Fees */}
      <Section id="fees">
        <SectionHeading eyebrow="Fees" title="Agreed with you, case by case" />
        <div className="mt-10">
          <FeesBlock />
        </div>
      </Section>

      {/* 6. Verify us */}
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

      {/* 7. FAQ and final call to action */}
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
      <CtaBand />
    </div>
  );
}
