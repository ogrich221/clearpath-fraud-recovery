import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { ContactForm } from "@/components/site/ContactForm";
import {
  CONSULTATION_CALLOUT,
  CONTACT_EMAIL,
  CONTACT_PHONE_PLACEHOLDER,
  REGISTERED_ADDRESS,
  SERVICES,
} from "@/content/site";
import { Missing } from "@/components/site/Missing";
import { PageHeader, Section } from "@/components/site/Section";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { scam?: string } => {
    const scam = search["scam"];
    return typeof scam === "string" && scam.length > 0 ? { scam } : {};
  },
  head: () =>
    pageHead(
      "Contact",
      "Request a consultation with Fundora Recovery. A short form — we never ask for passwords, PINs, codes, card numbers or seed phrases.",
    ),
  component: ContactPage,
});

function ContactPage() {
  const { scam } = Route.useSearch();
  const selectedService = SERVICES.find((service) => service.slug === scam);
  const initialScamType =
    selectedService?.formType ?? (scam === "other" ? ("Something else / not sure" as const) : undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [scam]);

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Contact"
        title="Request a consultation."
        intro="Four short fields. Tell us only what you are comfortable sharing. Recovery is never guaranteed."
      />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <div>
            {initialScamType ? (
              <div
                data-testid="fraud-consultation-message"
                className="mb-6 rounded-2xl bg-navy p-6 text-on-navy shadow-soft sm:p-7"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal">Your consultation</p>
                <h2 className="mt-2 font-display text-2xl font-semibold leading-snug sm:text-3xl">
                  {CONSULTATION_CALLOUT}
                </h2>
              </div>
            ) : null}
            {selectedService ? (
              <div className="mb-6 rounded-xl border border-teal bg-teal-wash p-5">
                <p className="font-semibold">You’re asking about {selectedService.title.toLowerCase()}.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selectedService.summary} You can change this selection in the form.
                </p>
              </div>
            ) : null}
            <ContactForm key={initialScamType ?? "general"} initialScamType={initialScamType} />
          </div>
          <aside className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold">What happens next</h2>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-muted-foreground marker:font-semibold marker:text-teal-deep">
                <li>We read what you have sent.</li>
                <li>We reply by email to arrange a consultation.</li>
                <li>We explain which channels may apply, and you decide whether to go further.</li>
              </ol>
            </div>
            <div>
              <h2 className="text-xl font-semibold">Other ways to reach us</h2>
              <div className="mt-4 space-y-3">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="break-all font-semibold text-teal-deep underline-offset-4 hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                <Missing block label={`Contact phone number (${CONTACT_PHONE_PLACEHOLDER})`} />
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Registered address:</span> {REGISTERED_ADDRESS}
                </p>
              </div>
            </div>
            <div className="rounded-xl border-l-4 border-teal bg-mist p-5">
              <h2 className="font-sans text-base font-semibold tracking-normal">If money is still leaving your account</h2>
              <p className="mt-2 text-[0.95rem] text-muted-foreground">
                Contact your bank first, using the number on your card or in your banking app. That is free and
                should not wait for us.
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </div>
  );
}
