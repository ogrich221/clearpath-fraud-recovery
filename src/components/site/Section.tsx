import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Section({
  id,
  tone = "white",
  className,
  children,
}: {
  id?: string;
  tone?: "white" | "mist" | "navy";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "py-20 sm:py-28",
        tone === "mist" && "bg-mist",
        tone === "navy" && "surface-navy",
        className,
      )}
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  onNavy = false,
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  onNavy?: boolean;
  as?: "h1" | "h2";
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? (
        <p
          className={cn(
            "mb-3 text-sm font-semibold uppercase tracking-[0.2em]",
            onNavy ? "text-teal" : "text-teal-deep",
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <Heading className="text-3xl font-semibold sm:text-4xl">{title}</Heading>
      {intro ? (
        <p className={cn("mt-5 text-lg", onNavy ? "text-on-navy-muted" : "text-muted-foreground")}>{intro}</p>
      ) : null}
    </div>
  );
}

/** Navy title band used at the top of every inner page. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: ReactNode }) {
  return (
    <div className="surface-navy hero-backdrop">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-teal">{eyebrow}</p>
        <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-6 max-w-2xl text-lg text-on-navy-muted">{intro}</p>
      </div>
    </div>
  );
}
