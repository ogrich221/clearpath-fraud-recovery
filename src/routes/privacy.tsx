import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/site/LegalPage";
import { CONTACT_EMAIL, REGISTERED_ADDRESS } from "@/content/site";
import { Missing } from "@/components/site/Missing";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead("Privacy", "How Fundora Recovery handles the personal information you share with us."),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy notice."
      intro="What we collect when you contact us, why, and what we never ask for."
    >
      <LegalSection title="Who we are">
        <p>Registered address: {REGISTERED_ADDRESS}</p>
        <Missing block label="Legal name of the company responsible for your data and registration number" />
      </LegalSection>
      <LegalSection title="What this website collects">
        <p>When you send the consultation form, we receive and store:</p>
        <ul>
          <li>your name and email address</li>
          <li>the type of scam you select</li>
          <li>the short description you write</li>
          <li>the date and time you sent the form and gave your consent</li>
        </ul>
        <p>
          <strong>
            We never ask for passwords, PINs, one-time codes, full card numbers, crypto seed phrases or remote
            access to your device.
          </strong>{" "}
          Please do not send them to us.
        </p>
      </LegalSection>
      <LegalSection title="Why we use it">
        <p>We use the details in the form only to reply to your request for a consultation.</p>
        <Missing block label="Legal basis for processing, as required where you operate" />
      </LegalSection>
      <LegalSection title="If you become a client">
        <p>
          If you choose to go ahead, we will ask for a government-issued identity document and the records you
          have kept about the scam.
        </p>
        <Missing block label="How identity documents and case evidence are stored, used and protected" />
      </LegalSection>
      <LegalSection title="Who we share it with">
        <Missing block label="Any third parties who receive personal data, and why" />
      </LegalSection>
      <LegalSection title="How long we keep it">
        <Missing block label="Retention periods for enquiries and for client case files" />
      </LegalSection>
      <LegalSection title="Your rights">
        <Missing block label="Your data rights, how to use them, and the data protection authority you can complain to" />
        <p>
          To make a privacy request, email{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="break-all font-semibold text-teal-deep underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
