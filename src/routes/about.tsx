import { createFileRoute } from "@tanstack/react-router";

import { CtaBand } from "@/components/site/CtaBand";
import { Missing } from "@/components/site/Missing";
import { PageHeader, Section, SectionHeading } from "@/components/site/Section";
import { VerifyBlock } from "@/components/site/VerifyBlock";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About",
      "Who Fundora Recovery is, how we work with people who have been scammed, and how to verify us.",
    ),
  component: AboutPage,
});

const PRINCIPLES = [
  {
    title: "Honest about outcomes",
    body: "We do not promise results. We tell you what each channel can and cannot do, and we say so if we do not think we can help.",
  },
  {
    title: "Respect, not judgement",
    body: "Being scammed is not a failure of intelligence. You decide how much to tell us and how fast to go.",
  },
  {
    title: "Your decisions, your accounts",
    body: "We never take control of your accounts or devices, and we never ask for passwords, PINs, codes, card numbers or seed phrases.",
  },
  {
    title: "The proper channels",
    body: "Our work is organising evidence and preparing disputes and reports for banks, card issuers and the authorities — the bodies that actually make decisions.",
  },
] as const;

function AboutPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="About"
        title="A consultancy for the paperwork after a scam."
        intro="Fundora Recovery helps fraud victims organise evidence, dispute transactions and report to the appropriate authorities. Recovery is never guaranteed."
      />
      <Section>
        <SectionHeading title="How we work" />
        <ul className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {PRINCIPLES.map((item) => (
            <li key={item.title} className="border-l-4 border-teal pl-6">
              <h3 className="text-xl font-semibold">{item.title}</h3>
              <p className="mt-2 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="mist">
        <SectionHeading title="Our story" />
        <div className="mt-6 max-w-2xl">
          <Missing block label="When and why Fundora Recovery was founded, and by whom" />
        </div>
      </Section>
      <Section>
        <SectionHeading
          eyebrow="Verify us"
          title="Check who we are"
          intro="Use these details to check us independently before you share anything."
        />
        <div className="mt-12">
          <VerifyBlock />
        </div>
      </Section>
      <CtaBand />
    </div>
  );
}
