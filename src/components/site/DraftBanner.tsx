import { SITE_IS_DRAFT } from "@/content/site";

export function DraftBanner() {
  if (!SITE_IS_DRAFT) return null;
  return (
    <div
      role="note"
      className="border-b border-notice-border bg-notice px-4 py-2 text-center text-sm font-medium text-notice-foreground"
    >
      Draft — not ready to publish. Details marked “To be provided” are still missing.
    </div>
  );
}
