import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAdmin } from "@/hooks/use-admin";
import { adminDocumentLink } from "@/lib/admin.functions";

/** Downloads one client document through a one-minute link. Each use is logged on the server. */
export function DocumentButton({ documentId, fileName }: { documentId: string; fileName: string }) {
  const { isSample } = useAdmin();
  const link = useServerFn(adminDocumentLink);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      const { url } = await link({ data: { documentId } });
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      toast.error("That document could not be opened. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="outline" className="h-10" disabled={isSample || busy} onClick={() => void handleClick()}>
      <Download aria-hidden="true" /> {busy ? "Opening…" : "Download"}
      <span className="sr-only"> {fileName}</span>
    </Button>
  );
}
