import { createFileRoute } from "@tanstack/react-router";
import { Download, EyeOff, FileText, FolderOpen, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { EmptyState, InlineError, PageTitle, Panel } from "@/components/portal/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { documentProblem } from "@/lib/claim-schema";
import { formatBytes, formatDateTime, type CaseDocument } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/portal/documents")({
  head: () => ({ meta: [{ title: "Documents | Fundora Recovery client area" }] }),
  component: Documents,
});

const BUCKET = "case-documents";

function Documents() {
  const { data, isSample, userId, refresh } = usePortal();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setFailure(null);
    setUploading(true);
    let saved = 0;
    for (const file of files) {
      const problem = documentProblem(file);
      if (problem) {
        setFailure(`${file.name}: ${problem}`);
        continue;
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80);
      const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
      const upload = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (upload.error) {
        setFailure(`${file.name} could not be uploaded. Please try again.`);
        continue;
      }
      const row = await supabase.from("case_documents").insert({
        user_id: userId,
        case_id: data.caseRecord?.id ?? null,
        storage_path: path,
        file_name: file.name.slice(0, 200),
        size_bytes: file.size,
        mime_type: file.type,
      });
      if (row.error) {
        await supabase.storage.from(BUCKET).remove([path]);
        setFailure(`${file.name} could not be saved. Please try again.`);
        continue;
      }
      saved += 1;
    }
    setUploading(false);
    if (saved > 0) {
      await refresh();
      toast.success(saved === 1 ? "Document uploaded." : `${saved} documents uploaded.`);
    }
  }

  async function handleDownload(doc: CaseDocument) {
    setBusyId(doc.id);
    const { data: blob, error } = await supabase.storage.from(BUCKET).download(doc.storage_path);
    setBusyId(null);
    if (error || !blob) {
      toast.error("That document could not be opened. Please try again.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = doc.file_name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function handleDelete(doc: CaseDocument) {
    setBusyId(doc.id);
    const removed = await supabase.storage.from(BUCKET).remove([doc.storage_path]);
    const row = removed.error ? removed : await supabase.from("case_documents").delete().eq("id", doc.id);
    setBusyId(null);
    if (row.error) {
      toast.error("That document could not be deleted. Please try again.");
      return;
    }
    await refresh();
    toast.success("Document deleted.");
  }

  return (
    <>
      <PageTitle title="Documents" intro="Upload the records that support your case. Only you and our team can open them." />
      <div className="space-y-6">
        <div
          role="note"
          className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-notice-border bg-notice p-4 text-[0.95rem] text-notice-foreground"
        >
          <EyeOff aria-hidden="true" className="mt-0.5 size-5" />
          <p>
            <strong>Before you upload:</strong> hide full card numbers and bank account numbers — leaving the last
            four digits is enough. Never upload passwords, PINs, one-time codes, seed phrases or private keys.
          </p>
        </div>

        <Panel
          title="Upload documents"
          description="PDF, PNG, JPG, WEBP or plain text. Up to 10 MB each. Files are sent over an encrypted connection."
        >
          <input
            ref={input}
            id="document-upload"
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,image/png,image/jpeg,image/webp,text/plain"
            className="sr-only"
            aria-label="Choose documents to upload"
            onChange={handleFiles}
            disabled={isSample || uploading}
          />
          <Button
            type="button"
            variant="cta"
            size="xl"
            disabled={isSample || uploading}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden="true" /> {uploading ? "Uploading…" : "Choose files"}
          </Button>
          {isSample ? (
            <p className="mt-3 text-sm text-muted-foreground">Uploading is switched off while sample data is shown.</p>
          ) : null}
          <InlineError message={failure} />
        </Panel>

        <Panel title="Your documents">
          {data.documents.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No documents yet"
              body="Bank statements, payment confirmations and screenshots of messages are the most useful place to start."
            />
          ) : (
            <ul className="divide-y">
              {data.documents.map((doc) => (
                <li
                  key={doc.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                >
                  <FileText aria-hidden="true" className="size-6 text-teal-deep" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{doc.file_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatBytes(doc.size_bytes)} · Uploaded {formatDateTime(doc.created_at)}
                    </p>
                  </div>
                  <div className="col-span-2 flex gap-2 sm:col-span-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11"
                      disabled={isSample || busyId === doc.id}
                      onClick={() => void handleDownload(doc)}
                    >
                      <Download aria-hidden="true" /> Download
                      <span className="sr-only"> {doc.file_name}</span>
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 text-destructive"
                          disabled={isSample || busyId === doc.id}
                        >
                          <Trash2 aria-hidden="true" /> Delete
                          <span className="sr-only"> {doc.file_name}</span>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this document?</AlertDialogTitle>
                          <AlertDialogDescription>
                            “{doc.file_name}” will be removed from your case. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep it</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void handleDelete(doc)}>Delete document</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
