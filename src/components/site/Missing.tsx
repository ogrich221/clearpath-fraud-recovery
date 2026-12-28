import { PencilLine } from "lucide-react";

import { cn } from "@/lib/utils";

/** Visible marker for business information that has not been provided yet. */
export function Missing({ label, block = false }: { label: string; block?: boolean }) {
  return (
    <span
      data-placeholder
      className={cn(
        "items-start gap-2 rounded-md border border-dashed border-notice-border bg-notice px-2.5 py-1 text-sm font-medium text-notice-foreground",
        block ? "flex w-full py-2.5" : "inline-flex align-baseline",
      )}
    >
      <PencilLine aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="font-bold">To be provided:</span> {label}
      </span>
    </span>
  );
}
