import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RECOVERY_DISCLAIMER, SERVICES } from "@/content/site";

export function ServiceCards() {
  return (
    <div>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((service) => (
          <li
            key={service.slug}
            id={service.slug}
            className="flex flex-col rounded-2xl border bg-card p-7 shadow-soft transition-shadow duration-200 hover:shadow-lg"
          >
            <span className="grid size-12 place-content-center rounded-xl bg-navy text-teal">
              <service.icon aria-hidden="true" className="size-6" />
            </span>
            <h3 className="mt-5 text-xl font-semibold">{service.title}</h3>
            <p className="mt-2 text-[0.975rem] text-muted-foreground">{service.summary}</p>

            <h4 className="mt-6 text-sm font-semibold uppercase tracking-widest text-teal-deep">We can</h4>
            <ul className="mt-3 space-y-2.5 text-[0.975rem]">
              {service.can.map((item) => (
                <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
                  <Check aria-hidden="true" className="mt-1 size-4 text-teal-deep" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <h4 className="mt-6 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              We cannot
            </h4>
            <ul className="mt-3 space-y-2.5 text-[0.975rem] text-muted-foreground">
              {service.cannot.map((item) => (
                <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
                  <X aria-hidden="true" className="mt-1 size-4" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-xl bg-mist p-4">
              <h4 className="text-sm font-semibold uppercase tracking-widest text-teal-deep">Useful records</h4>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {service.records.map((record) => (
                  <li key={record}>{record}</li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-7">
              <Button asChild variant="outline" className="w-full justify-between">
                <Link to="/contact" search={{ scam: service.slug }}>
                  <span>
                    Contact the team<span className="sr-only"> about {service.title}</span>
                  </span>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </li>
        ))}

        <li className="surface-navy flex flex-col justify-between rounded-2xl p-7">
          <div>
            <h3 className="text-xl font-semibold">Not sure which one fits?</h3>
            <p className="mt-3 text-on-navy-muted">
              Many scams involve more than one of these. Tell us what happened in your own words and we will
              say which channels may apply.
            </p>
          </div>
          <Link
            to="/contact"
            search={{ scam: "other" }}
            className="mt-8 inline-flex items-center gap-2 font-semibold text-teal underline-offset-4 hover:underline"
          >
            Request a consultation <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </li>
      </ul>
      <p className="mt-8 text-muted-foreground">
        In every case, the decision belongs to your bank, card issuer, exchange or the authorities.{" "}
        <strong className="text-foreground">{RECOVERY_DISCLAIMER}</strong>
      </p>
    </div>
  );
}
