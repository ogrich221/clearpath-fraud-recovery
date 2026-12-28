import type { ReactNode } from "react";

import { Missing } from "./Missing";
import { PageHeader, Section } from "./Section";

export function LegalPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="page-enter">
      <PageHeader eyebrow={eyebrow} title={title} intro={intro} />
      <Section>
        <div className="mx-auto max-w-3xl space-y-12">
          <Missing
            block
            label="This page is a draft outline. It must be completed and reviewed by a qualified legal adviser before the site is published."
          />
          {children}
        </div>
      </Section>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-4 space-y-4 text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-2">
        {children}
      </div>
    </section>
  );
}
