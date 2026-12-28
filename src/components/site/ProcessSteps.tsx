import { Clock, FileText } from "lucide-react";

import { PROCESS_STEPS, PROCESS_TIMELINE } from "@/content/site";

export function ProcessSteps() {
  return (
    <div>
      <ol className="grid gap-px overflow-hidden rounded-2xl border border-navy-line bg-navy-line md:grid-cols-2 lg:grid-cols-4">
        {PROCESS_STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col bg-navy-soft p-7">
            <span className="font-display text-sm font-semibold tracking-widest text-teal">
              STEP {index + 1}
            </span>
            <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
            <p className="mt-3 text-[0.975rem] text-on-navy-muted">{step.body}</p>
            <div className="mt-auto pt-6">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-on-navy">
                <FileText aria-hidden="true" className="size-4 text-teal" />
                What to have ready
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-on-navy-muted marker:text-teal">
                {step.documents.map((doc) => (
                  <li key={doc}>{doc}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-5 rounded-2xl border border-navy-line p-7 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-teal">
            <Clock aria-hidden="true" className="size-4" />
            {PROCESS_TIMELINE.label}
          </p>
          <p className="mt-1 font-display text-4xl font-semibold">{PROCESS_TIMELINE.headline}</p>
        </div>
        <p className="text-on-navy-muted">{PROCESS_TIMELINE.caveat}</p>
      </div>
    </div>
  );
}
