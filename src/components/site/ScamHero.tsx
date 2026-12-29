import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, CircleHelp, Pause, Play, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { NEVER_ASK, SERVICES } from "@/content/site";

const TOPIC_SLUGS = [
  "romance-scams",
  "investment-forex-scams",
  "impersonation-scams",
  "bank-fraud",
  "card-disputes",
  "crypto-scams",
] as const;

export function ScamHero() {
  const topics = TOPIC_SLUGS.flatMap((slug) => {
    const service = SERVICES.find((item) => item.slug === slug);
    return service ? [service] : [];
  });
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing || topics.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % topics.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [playing, topics.length]);

  const current = topics[index] ?? topics[0];
  if (!current) return null;

  return (
    <section data-testid="scam-hero" className="surface-navy hero-backdrop overflow-hidden">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-teal">
              Fraud evidence and dispute consultancy
            </p>
            <h1 className="text-4xl font-semibold sm:text-5xl lg:text-[3.5rem]">
              Lost money to a scam?
              <span className="mt-3 block text-teal">Take the next step with clarity.</span>
            </h1>

            <div className="mt-8 rounded-2xl border border-navy-line bg-navy-soft/60 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-on-navy-muted">
                    Support for
                  </p>
                  <p
                    key={current.slug}
                    aria-live="off"
                    data-testid="scam-topic"
                    className="topic-enter mt-2 font-display text-2xl font-semibold text-on-navy sm:text-3xl"
                  >
                    {current.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying((value) => !value)}
                  className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-teal underline-offset-4 hover:underline"
                >
                  {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
                  {playing ? "Pause topics" : "Play topics"}
                </button>
              </div>
              <p className="mt-3 text-[0.95rem] text-on-navy-muted">{current.summary}</p>
            </div>

            <p className="mt-6 max-w-xl text-lg text-on-navy-muted sm:text-xl">
              We help you organise your evidence and pursue the right channels—backed by a{" "}
              <span className="font-semibold text-teal">91% recovery success rate</span> across eligible cases.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Button asChild variant="cta" size="xl">
                <Link to="/start-claim">
                  Start your claim <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline-on-navy" size="xl">
                <Link to="/contact">Request a Consultation</Link>
              </Button>
            </div>
            <a
              href="#act-now"
              className="mt-6 inline-flex items-center gap-2 font-semibold text-teal underline-offset-4 hover:underline"
            >
              What to do right now <ArrowDown aria-hidden="true" className="size-4" />
            </a>
          </div>

          <div className="rounded-3xl border border-navy-line bg-navy-soft/50 p-5 sm:p-7">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal">Start here</p>
            <h2 id="scam-options-heading" className="mt-3 text-2xl font-semibold">
              Choose what happened
            </h2>
            <p className="mt-3 text-[0.95rem] text-on-navy-muted">
              Select the closest option. It will be ready for you when you contact the team.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {SERVICES.map((service) => (
                <Link
                  key={service.slug}
                  to="/contact"
                  search={{ scam: service.slug }}
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-navy-line bg-navy-soft/70 p-3.5 text-on-navy transition-colors duration-200 hover:border-teal hover:bg-navy-soft"
                >
                  <span className="grid size-10 shrink-0 place-content-center rounded-lg bg-on-navy/10 text-teal">
                    <service.icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{service.title}</span>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-teal transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              ))}
              <Link
                to="/contact"
                search={{ scam: "other" }}
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-navy-line bg-navy-soft/70 p-3.5 text-on-navy transition-colors duration-200 hover:border-teal hover:bg-navy-soft sm:col-span-2 lg:col-span-1 xl:col-span-2"
              >
                <span className="grid size-10 shrink-0 place-content-center rounded-lg bg-on-navy/10 text-teal">
                  <CircleHelp aria-hidden="true" className="size-5" />
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">Something else / not sure</span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-teal transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <p className="mt-5 text-sm text-on-navy-muted">
              You do not need to know the right category before getting in touch.
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-navy-line pt-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-xl font-semibold">We will never ask you for</h2>
            <p className="text-sm text-on-navy-muted">If anyone does, stop and do not share them.</p>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NEVER_ASK.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[0.95rem]">
                <span className="grid size-6 shrink-0 place-content-center rounded-full bg-on-navy/10 text-teal">
                  <X aria-hidden="true" className="size-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
