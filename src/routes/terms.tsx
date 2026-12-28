import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/site/LegalPage";
import { REGISTERED_ADDRESS } from "@/content/site";
import { Missing } from "@/components/site/Missing";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead("Terms", "The terms that apply to Fundora Recovery's website and consultancy service."),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of service."
      intro="What our service is, what it is not, and what we each agree to."
    >
      <LegalSection title="Who provides the service">
        <p>Registered address: {REGISTERED_ADDRESS}</p>
        <Missing block label="Legal name of the company and registration number" />
      </LegalSection>
      <LegalSection title="What the service is">
        <p>
          Fundora Recovery is a consultancy. We help you organise evidence, prepare disputes for your bank or
          card issuer, and prepare reports for the appropriate authorities.
        </p>
      </LegalSection>
      <LegalSection title="No guarantee of recovery">
        <p>
          <strong>Recovery is never guaranteed.</strong> Decisions are made by your bank, card issuer, exchange
          or the authorities, not by us. Nothing on this website or said by our team is a promise that money
          will be returned.
        </p>
      </LegalSection>
      <LegalSection title="What you can do for free">
        <p>
          You can contact your bank, change your passwords, keep your records and report to the police or the
          relevant agency yourself, at no cost. You are not required to use us.
        </p>
      </LegalSection>
      <LegalSection title="Fees and refunds">
        <p>
          Fees are agreed with our team for each case, depending on how complex the investigation is. See{" "}
          <Link to="/fees" className="font-semibold text-teal-deep underline underline-offset-4">
            Fees
          </Link>
          .
        </p>
        <Missing block label="When payment is due, how it is taken, and the exact refund terms" />
      </LegalSection>
      <LegalSection title="What we will never ask for">
        <p>
          We never ask for passwords, PINs, one-time codes, full card numbers, crypto seed phrases or remote
          access to your device.
        </p>
      </LegalSection>
      <LegalSection title="Ending the agreement">
        <Missing block label="How either side can end the agreement, and any cancellation rights" />
      </LegalSection>
      <LegalSection title="Liability and governing law">
        <Missing block label="Liability terms, governing law and jurisdiction" />
      </LegalSection>
    </LegalPage>
  );
}
