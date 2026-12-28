import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RECOVERY_DISCLAIMER } from "@/content/site";

export function CtaBand() {
  return (
    <section className="surface-navy hero-backdrop">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <h2 className="text-3xl font-semibold sm:text-4xl">Talk it through, at your own pace.</h2>
          <p className="mt-4 max-w-xl text-lg text-on-navy-muted">
            A consultation is a conversation about what happened and which channels may apply. There is no
            obligation to go further. {RECOVERY_DISCLAIMER}
          </p>
        </div>
        <div className="flex flex-col gap-3 justify-self-start sm:flex-row lg:flex-col">
          <Button asChild variant="cta" size="xl">
            <Link to="/start-claim">
              Start your claim <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline-on-navy" size="xl">
            <Link to="/contact">Request a Consultation</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
