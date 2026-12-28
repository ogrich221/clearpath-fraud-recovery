import { createFileRoute } from "@tanstack/react-router";

import { ContactForm } from "@/components/site/ContactForm";
import { Missing } from "@/components/site/Missing";
import { PageHeader, Section } from "@/components/site/Section";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead(
      "Contact",
      "Request a consultation with Fundora Recovery. A short form — we never ask for passwords, PINs, codes, card numbers or seed phrases.",
    ),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Contact"
        title="Request a consultation."
        intro="Four short fields. Tell us only what you are comfortable sharing. Recovery is never guaranteed."
      />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <ContactForm />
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
                <Missing block label="Contact email address" />
                <Missing block label="Registered address" />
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
