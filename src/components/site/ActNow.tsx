import { ACT_NOW } from "@/content/site";

import { Section, SectionHeading } from "./Section";

export function ActNow() {
  return (
    <Section id="act-now" tone="mist">
      <SectionHeading
        eyebrow="Act now"
        title="Four things to do today, with or without us"
        intro="If you have just realised you were scammed, these steps matter most. Take them in this order if you can."
      />
      <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ACT_NOW.map((step, index) => (
          <li
            key={step.title}
            className="flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                <step.icon aria-hidden="true" className="size-5" />
              </span>
              <span aria-hidden="true" className="font-display text-3xl font-semibold text-border">
                {index + 1}
              </span>
            </div>
            <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 text-[0.975rem] text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 rounded-xl border-l-4 border-teal bg-card px-5 py-4 font-medium">
        These steps are free to do yourself. You do not need us, or anyone else, to take them.
      </p>
    </Section>
  );
}
