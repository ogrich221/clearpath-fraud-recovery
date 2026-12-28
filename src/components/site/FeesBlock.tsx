import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { RECOVERY_DISCLAIMER } from "@/content/site";

import { Missing } from "./Missing";

export function FeesBlock() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="space-y-5 text-lg">
        <p>
          We do not have a fixed price list. Fees are discussed and agreed with our team for each case,
          depending on how complex the investigation is.
        </p>
        <p className="text-muted-foreground">
          Contact us to talk through your situation. Ask for the fee and the refund terms in writing, and take
          the time you need before you agree to anything.
        </p>
        <Button asChild variant="default" size="xl">
          <Link to="/contact">Discuss your case and fees</Link>
        </Button>
      </div>

      <dl className="divide-y rounded-2xl border bg-card shadow-soft">
        <div className="p-6">
          <dt className="font-semibold">How fees are set</dt>
          <dd className="mt-1.5 text-muted-foreground">
            Agreed individually with our team, based on the complexity of your case.
          </dd>
        </div>
        <div className="p-6">
          <dt className="font-semibold">When and how fees are charged</dt>
          <dd className="mt-2">
            <Missing block label="When payment is due and how it is taken" />
          </dd>
        </div>
        <div className="p-6">
          <dt className="font-semibold">Refund terms</dt>
          <dd className="mt-2">
            <Missing block label="Exact refund terms" />
          </dd>
        </div>
        <div className="p-6">
          <dt className="font-semibold">What a fee does not buy</dt>
          <dd className="mt-1.5 text-muted-foreground">
            A fee pays for our work on your evidence, disputes and reports. It does not buy an outcome.{" "}
            {RECOVERY_DISCLAIMER}
          </dd>
        </div>
        <div className="p-6">
          <dt className="font-semibold">What is free</dt>
          <dd className="mt-1.5 text-muted-foreground">
            Contacting your bank, changing your passwords, keeping your records and reporting to the police or
            the relevant agency cost nothing to do yourself.
          </dd>
        </div>
      </dl>
    </div>
  );
}
