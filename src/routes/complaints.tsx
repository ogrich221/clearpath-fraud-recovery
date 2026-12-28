import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/site/LegalPage";
import { CONTACT_EMAIL, REGISTERED_ADDRESS } from "@/content/site";
import { Missing } from "@/components/site/Missing";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/complaints")({
  head: () =>
    pageHead("Complaints", "How to raise a concern about Fundora Recovery and what happens next."),
  component: ComplaintsPage,
});

function ComplaintsPage() {
  return (
    <LegalPage
      eyebrow="Complaints"
      title="If something is not right, tell us."
      intro="You have already been through enough. If our service falls short, we want to know and to put it right."
    >
      <LegalSection title="How to complain">
        <p>Tell us what went wrong and what you would like us to do about it. Please include:</p>
        <ul>
          <li>your name and the email address you used with us</li>
          <li>what happened, and when</li>
          <li>what would resolve it for you</li>
        </ul>
        <p>Please do not include passwords, PINs, codes, card numbers or seed phrases.</p>
        <p>
          Email your complaint to{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="break-all font-semibold text-teal-deep underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
        <p>Postal address for complaints: {REGISTERED_ADDRESS}</p>
      </LegalSection>
      <LegalSection title="What happens next">
        <Missing block label="Who handles complaints, when we acknowledge them and when you can expect a final answer" />
      </LegalSection>
      <LegalSection title="If you are still unhappy">
        <Missing block label="The independent body or regulator you can take an unresolved complaint to" />
      </LegalSection>
    </LegalPage>
  );
}
