import { CircleAlert, FlaskConical, ShieldCheck, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_IS_DRAFT } from "@/content/site";
import { usePortal } from "@/hooks/use-portal";
import { cn } from "@/lib/utils";

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      {intro ? <p className="mt-3 max-w-2xl text-muted-foreground">{intro}</p> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft sm:p-7", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{title}</h2>
          {description ? <p className="mt-1.5 text-[0.95rem] text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed bg-mist px-5 py-8 text-center">
      <Icon aria-hidden="true" className="mx-auto size-8 text-teal-deep" />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[0.95rem] text-muted-foreground">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-lg border border-destructive p-3 text-[0.95rem] font-medium text-destructive"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4" />
      <span>{message}</span>
    </p>
  );
}

/** Shown on every page of the client area. */
export function HonestyNote() {
  return (
    <div
      role="note"
      className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-teal-wash p-4 text-[0.95rem]"
    >
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
      <p>
        <strong>Recovery is not guaranteed.</strong> This area shows only updates your case officer has recorded.
        We will never ask you to pay a fee to “release” money, and never ask for bank PINs, one-time codes, card
        details, seed phrases, private keys or remote access to your device.
      </p>
    </div>
  );
}

/** Design-preview control. It exists only while the site is a draft. */
export function SampleBanner() {
  const { isSample, setSample } = usePortal();
  if (!SITE_IS_DRAFT) return null;
  return (
    <div
      role="note"
      data-testid="sample-banner"
      className="mb-8 flex flex-col gap-3 rounded-xl border border-dashed border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <FlaskConical aria-hidden="true" className="mt-0.5 size-5" />
        {isSample ? (
          <span>
            <strong>Sample data — not a real case.</strong> Everything below is made up to show the design.
            Uploading, messaging and case changes are switched off.
          </span>
        ) : (
          <span>
            <strong>Design preview.</strong> You are looking at this account’s real records. Sample data is
            available to review the layout.
          </span>
        )}
      </p>
      <Button
        type="button"
        variant="outline"
        className="h-10 shrink-0 border-notice-border bg-background"
        onClick={() => setSample(!isSample)}
      >
        {isSample ? "Show real records" : "Show sample data"}
      </Button>
    </div>
  );
}

export function PortalSkeleton() {
  return (
    <div role="status" aria-label="Loading your records" className="space-y-6">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <span className="sr-only">Loading your records…</span>
    </div>
  );
}
