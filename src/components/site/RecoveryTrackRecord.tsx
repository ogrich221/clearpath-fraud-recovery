import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import {
  GLOBAL_REACH,
  RECOVERY_DISCLAIMER,
  RECOVERY_HIGHLIGHTS,
  RECOVERY_STATS,
} from "@/content/site";

import { Section, SectionHeading } from "./Section";

export function RecoveryTrackRecord() {
  return (
    <Section id="recoveries" tone="mist">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <SectionHeading
          eyebrow="Global track record & commitment"
          title="Over 389,000 successful recoveries—and ready to help recover yours"
          intro="From single-transfer bank fraud to complex cross-border investment and crypto scams, our team has helped clients recover funds across 44 U.S. states, 84 countries worldwide, and 4 continents. Whatever your loss, we are committed to pursuing every lawful channel to help recover it all."
        />
        <Link
          to="/contact"
          className="inline-flex shrink-0 items-center gap-2 font-semibold text-teal-deep underline-offset-4 hover:underline"
        >
          Start your case review <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {/* Key recovery metrics */}
      <dl className="mt-12 grid gap-5 sm:grid-cols-3">
        {RECOVERY_STATS.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="grid size-11 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                <stat.icon aria-hidden="true" className="size-5" />
              </span>
            </div>
            <dd className="mt-5 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              {stat.value}
            </dd>
            <dt className="mt-2 text-base font-semibold text-foreground">{stat.label}</dt>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{stat.detail}</p>
          </div>
        ))}
      </dl>

      {/* Global footprint bar */}
      <div className="mt-6 grid gap-4 rounded-2xl border bg-card p-6 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
        {GLOBAL_REACH.map((item) => (
          <div key={item.value} className="flex items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-content-center rounded-lg bg-teal-wash text-teal-deep">
              <item.icon aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="font-display text-lg font-bold leading-tight text-foreground">{item.value}</p>
              <p className="text-sm text-muted-foreground">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* How recoveries are achieved */}
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {RECOVERY_HIGHLIGHTS.map((item) => (
          <div
            key={item.title}
            className="flex flex-col rounded-2xl border bg-card/80 p-6 shadow-soft"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-content-center rounded-lg bg-teal-wash text-teal-deep">
                <item.icon aria-hidden="true" className="size-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-deep">
                {item.category}
              </span>
            </div>
            <h3 className="mt-4 text-lg font-semibold text-foreground">{item.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground">{item.summary}</p>
          </div>
        ))}
      </div>

      <p className="mt-8 rounded-xl border-l-4 border-teal bg-card px-5 py-4 text-[0.95rem] font-medium text-foreground">
        We are dedicated to helping every client pursue full recovery across bank, card, investment, and
        crypto cases. {RECOVERY_DISCLAIMER}
      </p>
    </Section>
  );
}
