import { cn } from "@/lib/utils";

import { Wordmark } from "./Wordmark";

/** The company logo with a quiet progress bar, shown whenever something is loading. */
export function LogoLoader({ label = "Loading…", fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("grid place-content-center justify-items-center gap-5 px-6 py-16", fullScreen && "min-h-screen bg-mist")}
    >
      <Wordmark className="scale-125" />
      <span aria-hidden="true" className="relative h-1 w-40 overflow-hidden rounded-full bg-border">
        <span className="logo-loader-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-teal-deep" />
      </span>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
    </div>
  );
}
