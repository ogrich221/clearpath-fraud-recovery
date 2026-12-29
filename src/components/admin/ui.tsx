import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, CircleAlert, Download, FlaskConical, Inbox } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { LogoLoader } from "@/components/site/LogoLoader";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { SITE_IS_DRAFT } from "@/content/site";
import { useAdmin } from "@/hooks/use-admin";
import { PAGE_SIZE } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

export function AdminTitle({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold">{title}</h1>
        {intro ? <p className="mt-2 max-w-2xl text-muted-foreground">{intro}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function BackLink({ to, label }: { to: "/admin/users" | "/admin/cases"; label: string }) {
  return (
    <Link
      to={to}
      className="mb-5 inline-flex items-center gap-2 font-semibold text-teal-deep underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Back to {label}
    </Link>
  );
}

export function Card({ title, description, action, children, className }: {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft sm:p-6", className)}>
      {title ? (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description ? <p className="mt-1 text-[0.95rem] text-muted-foreground">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-dashed bg-mist px-5 py-10 text-center">
      <Inbox aria-hidden="true" className="mx-auto size-8 text-teal-deep" />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[0.95rem] text-muted-foreground">{body}</p>
    </div>
  );
}

/** Loading (company logo), error with retry, then the content. */
export function DataState<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.isPending) return <LogoLoader label="Loading records…" />;
  if (query.isError) {
    return (
      <div role="alert" className="rounded-2xl border bg-card p-8 text-center shadow-soft">
        <CircleAlert aria-hidden="true" className="mx-auto size-9 text-destructive" />
        <p className="mt-3 text-lg font-semibold">These records could not be loaded</p>
        <p className="mx-auto mt-1.5 max-w-md text-[0.95rem] text-muted-foreground">
          Nothing has been changed. If your admin session has ended, sign in again.
        </p>
        <Button type="button" variant="cta" className="mt-5 h-11" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <>{children(query.data)}</>;
}

const TONES: Record<string, string> = {
  good: "bg-teal-wash text-teal-deep",
  warn: "bg-notice text-notice-foreground",
  bad: "bg-destructive/10 text-destructive",
  plain: "bg-mist text-foreground",
};

export function Badge({ tone = "plain", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", TONES[tone])}>
      {children}
    </span>
  );
}

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        {total} {total === 1 ? "record" : "records"} · Page {page + 1} of {pages}
      </span>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="h-10" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft aria-hidden="true" /> Previous
        </Button>
        <Button type="button" variant="outline" className="h-10" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function ExportButton({ onExport, busy }: { onExport: () => void; busy: boolean }) {
  const { isSample } = useAdmin();
  return (
    <Button type="button" variant="outline" className="h-11" disabled={isSample || busy} onClick={onExport}>
      <Download aria-hidden="true" /> {busy ? "Preparing…" : "Export CSV"}
    </Button>
  );
}

/** A sensitive action: asks for a written reason, and optionally a typed word, before it runs. */
export function ReasonDialog({
  trigger,
  variant = "outline",
  title,
  description,
  confirmLabel,
  reasonLabel = "Reason",
  confirmWord,
  disabled,
  onConfirm,
}: {
  trigger: ReactNode;
  variant?: ButtonProps["variant"];
  title: string;
  description: string;
  confirmLabel: string;
  reasonLabel?: string;
  confirmWord?: string;
  disabled?: boolean;
  onConfirm: (reason: string) => Promise<boolean>;
}) {
  const { isSample } = useAdmin();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = reason.trim().length >= 10 && (!confirmWord || word.trim().toUpperCase() === confirmWord);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    const done = await onConfirm(reason.trim());
    setBusy(false);
    if (done) {
      setOpen(false);
      setReason("");
      setWord("");
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className="h-11" disabled={isSample || disabled}>
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={handleSubmit}>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="reason-text" className="font-semibold">
                {reasonLabel}
              </Label>
              <p id="reason-hint" className="mt-1 text-sm text-muted-foreground">
                At least 10 characters. It is saved in the audit log.
              </p>
              <Textarea
                id="reason-text"
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                aria-describedby="reason-hint"
                className="mt-2 border-input bg-background text-base md:text-base"
              />
            </div>
            {confirmWord ? (
              <div>
                <Label htmlFor="reason-word" className="font-semibold">
                  Type {confirmWord} to confirm
                </Label>
                <Input
                  id="reason-word"
                  autoComplete="off"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  className="mt-2 h-11 border-input bg-background text-base md:text-base"
                />
              </div>
            ) : null}
          </div>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <Button type="submit" variant="default" className="h-10" disabled={!ready || busy}>
              {busy ? "Working…" : confirmLabel}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Design-preview control. It exists only while the site is a draft. */
export function AdminSampleBanner() {
  const { isSample, setSample } = useAdmin();
  if (!SITE_IS_DRAFT) return null;
  return (
    <div
      role="note"
      className="mb-7 flex flex-col gap-3 rounded-xl border border-dashed border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <FlaskConical aria-hidden="true" className="mt-0.5 size-5" />
        {isSample ? (
          <span>
            <strong>Sample data — not real clients or cases.</strong> Everything below is made up for design and
            testing. Changes and exports are switched off.
          </span>
        ) : (
          <span>
            <strong>Design preview.</strong> You are looking at real records. Sample data is available to review
            the layout.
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

export const tableWrap = "overflow-x-auto rounded-2xl border bg-card shadow-soft";
export const inputClass = "h-11 border-input bg-background text-base md:text-base";
