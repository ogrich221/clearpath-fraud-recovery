import { cn } from "@/lib/utils";

/** Original Fundora Recovery wordmark: an "F" whose middle stroke is the teal "return" line. */
export function Wordmark({ className, onNavy = false }: { className?: string; onNavy?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className={cn("size-9 shrink-0 rounded-lg", onNavy && "ring-1 ring-on-navy/25")}
      >
        <rect width="32" height="32" rx="8" className="fill-navy" />
        <path
          d="M10 24V9.5A1.5 1.5 0 0 1 11.5 8H23"
          fill="none"
          strokeWidth="3.2"
          strokeLinecap="round"
          className="stroke-on-navy"
        />
        <path d="M10 16.5h9.5" fill="none" strokeWidth="3.2" strokeLinecap="round" className="stroke-teal" />
        <circle cx="23" cy="23" r="2.2" className="fill-teal" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-tight">Fundora</span>
        <span
          className={cn(
            "mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.28em]",
            onNavy ? "text-teal" : "text-teal-deep",
          )}
        >
          Recovery
        </span>
      </span>
    </span>
  );
}
