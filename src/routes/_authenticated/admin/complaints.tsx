import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";

import { AdminTitle, Badge, Card, DataState, Empty, ReasonDialog, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_COMPLAINTS } from "@/lib/admin-sample";
import type { ComplaintRow } from "@/lib/admin-types";
import { adminCreateComplaint, adminListComplaints, adminUpdateComplaint } from "@/lib/admin.functions";
import { formatDate } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/complaints")({
  head: () => ({ meta: [{ title: "Complaints | Fundora Recovery admin" }] }),
  component: ComplaintsPage,
});

const LABELS: Record<string, { label: string; tone: "good" | "warn" | "plain" }> = {
  open: { label: "Open", tone: "warn" },
  investigating: { label: "Investigating", tone: "plain" },
  resolved: { label: "Resolved", tone: "good" },
};

function ComplaintsPage() {
  const [status, setStatus] = useState("");
  const load = useServerFn(adminListComplaints);
  const update = useServerFn(adminUpdateComplaint);
  const { run } = useAdminAction();
  const query = useAdminQuery(["complaints", status], () => load({ data: { status } }), () =>
    SAMPLE_COMPLAINTS.filter((row) => !status || row.status === status),
  );

  const change = (row: ComplaintRow, next: "open" | "investigating" | "resolved", done: string) => (reason: string) =>
    run(() => update({ data: { complaintId: row.id, status: next, reason } }), done);

  return (
    <>
      <AdminTitle title="Complaints" intro="A register of complaints received by email, post or phone, and how each was resolved." />
      <div className="space-y-6">
        <NewComplaint />
        <div className="max-w-xs">
          <Select value={status || "all"} onValueChange={(value) => setStatus(value === "all" ? "" : value)}>
            <SelectTrigger aria-label="Filter by status" className={`${inputClass} w-full`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All complaints</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="investigating">Investigating</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DataState query={query}>
          {(rows) =>
            rows.length === 0 ? (
              <Empty title={status ? "No complaints with that status" : "No complaints logged"} body="Log a complaint above as soon as it is received." />
            ) : (
              <ul className="space-y-4">
                {rows.map((row) => {
                  const state = LABELS[row.status] ?? { label: row.status, tone: "plain" as const };
                  return (
                    <li key={row.id} className="rounded-2xl border bg-card p-5 shadow-soft">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{row.reference}</span>
                        <Badge tone={state.tone}>{state.label}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {row.complainant_name}
                        {row.complainant_contact ? ` · ${row.complainant_contact}` : ""} · Received {formatDate(row.received_on)}
                        {row.due_on ? ` · Respond by ${formatDate(row.due_on)}` : ""}
                      </p>
                      <p className="mt-3 whitespace-pre-wrap break-words">{row.summary}</p>
                      {row.resolution ? (
                        <p className="mt-3 rounded-lg bg-teal-wash p-3 text-[0.95rem]">
                          <strong>Resolution:</strong> {row.resolution}
                        </p>
                      ) : null}
                      <div className="mt-4 flex flex-wrap gap-2">
                        {row.status === "open" ? (
                          <ReasonDialog
                            trigger="Start investigating"
                            title="Mark as investigating?"
                            description="Note what you are looking into."
                            reasonLabel="Note"
                            confirmLabel="Mark investigating"
                            onConfirm={change(row, "investigating", "Complaint updated.")}
                          />
                        ) : null}
                        {row.status !== "resolved" ? (
                          <ReasonDialog
                            trigger="Resolve"
                            variant="cta"
                            title="Resolve this complaint?"
                            description="Record the outcome and what the complainant was told."
                            reasonLabel="Resolution"
                            confirmLabel="Resolve complaint"
                            onConfirm={change(row, "resolved", "Complaint resolved.")}
                          />
                        ) : (
                          <ReasonDialog
                            trigger="Reopen"
                            title="Reopen this complaint?"
                            description="Give the reason it needs more work."
                            confirmLabel="Reopen"
                            onConfirm={change(row, "open", "Complaint reopened.")}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          }
        </DataState>
      </div>
    </>
  );
}

function NewComplaint() {
  const { isSample } = useAdmin();
  const create = useServerFn(adminCreateComplaint);
  const { run, busy } = useAdminAction();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [receivedOn, setReceivedOn] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [summary, setSummary] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const done = await run(() => create({ data: { name, contact, receivedOn, dueOn, summary } }), "Complaint logged.");
    if (done) {
      setName("");
      setContact("");
      setReceivedOn("");
      setDueOn("");
      setSummary("");
    }
  }

  return (
    <Card title="Log a complaint">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="complaint-name" className="font-semibold">
            Who complained
          </Label>
          <Input id="complaint-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="complaint-contact" className="font-semibold">
            Their email or phone
          </Label>
          <Input id="complaint-contact" maxLength={255} value={contact} onChange={(e) => setContact(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="complaint-received" className="font-semibold">
            Date received
          </Label>
          <Input id="complaint-received" type="date" required value={receivedOn} onChange={(e) => setReceivedOn(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="complaint-due" className="font-semibold">
            Respond by (optional)
          </Label>
          <Input id="complaint-due" type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <Label htmlFor="complaint-summary" className="font-semibold">
            Summary of the complaint
          </Label>
          <Textarea id="complaint-summary" rows={3} required maxLength={4000} value={summary} onChange={(e) => setSummary(e.target.value)} className="mt-2 border-input bg-background text-base md:text-base" />
        </div>
        <div>
          <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy}>
            Log complaint
          </Button>
        </div>
      </form>
    </Card>
  );
}
