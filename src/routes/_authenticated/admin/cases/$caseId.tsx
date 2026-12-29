import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Lock, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AdminTitle, BackLink, Badge, Card, DataState, Empty, ReasonDialog, inputClass } from "@/components/admin/ui";
import { DocumentButton } from "@/components/admin/DocumentButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { sampleCase } from "@/lib/admin-sample";
import type { CaseDetail } from "@/lib/admin-types";
import {
  adminAddNote,
  adminAddTask,
  adminGetCase,
  adminReply,
  adminSetTaskDone,
  adminUpdateCaseDetails,
  adminUpdateCaseStatus,
} from "@/lib/admin.functions";
import { CASE_STATUSES, statusLabel } from "@/lib/claim-schema";
import { formatBytes, formatDate, formatDateTime, formatMoney } from "@/lib/portal-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/cases/$caseId")({
  head: () => ({ meta: [{ title: "Case | Fundora Recovery admin" }] }),
  component: CasePage,
});

const area = "border-input bg-background text-base md:text-base";

function CasePage() {
  const { caseId } = Route.useParams();
  const load = useServerFn(adminGetCase);
  const query = useAdminQuery<CaseDetail | null>(["case", caseId], () => load({ data: { caseId } }), () => sampleCase(caseId));
  return (
    <>
      <BackLink to="/admin/cases" label="Cases" />
      <DataState query={query}>
        {(record) => (record ? <CaseView record={record} /> : <Empty title="Case not found" body="It may have been deleted with its client account." />)}
      </DataState>
    </>
  );
}

function CaseView({ record }: { record: CaseDetail }) {
  return (
    <>
      <AdminTitle title={record.reference} intro={`${record.scam_type} · reported ${formatDate(record.date_reported)}`} />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card title="Summary">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Client</dt>
                <dd className="mt-1">
                  <Link
                    to="/admin/users/$userId"
                    params={{ userId: record.user_id }}
                    className="font-semibold text-teal-deep underline-offset-4 hover:underline"
                  >
                    {record.client_name}
                  </Link>
                  <span className="block break-all text-sm text-muted-foreground">{record.client_email}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <Badge tone="good">{statusLabel(record.status)}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Approximate amount lost (as stated by the client)</dt>
                <dd className="mt-1 font-medium">{formatMoney(record.amount_lost, record.currency)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Incident date</dt>
                <dd className="mt-1 font-medium">{formatDate(record.incident_date)}</dd>
              </div>
            </dl>
            <p className="mt-5 whitespace-pre-wrap break-words border-t pt-4 text-[0.95rem]">{record.summary}</p>
          </Card>
          <StatusCard record={record} />
          <DetailsCard record={record} />
          <TasksCard record={record} />
        </div>
        <div className="space-y-6">
          <MessagesCard record={record} />
          <NotesCard record={record} />
          <Card title="Client documents" description="Opening a document is recorded in the audit log.">
            {record.documents.length === 0 ? (
              <Empty title="No documents" body="Use “Request documents” to ask the client for what you need." />
            ) : (
              <ul className="divide-y">
                {record.documents.map((doc) => (
                  <li key={doc.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{doc.file_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatBytes(doc.size_bytes)} · {formatDateTime(doc.created_at)}
                      </p>
                    </div>
                    <DocumentButton documentId={doc.id} fileName={doc.file_name} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card
            title="Invoices and receipts"
            action={
              <Link to="/admin/payments" className="font-semibold text-teal-deep underline-offset-4 hover:underline">
                Open Payments
              </Link>
            }
          >
            {record.invoices.length === 0 ? (
              <Empty title="Nothing issued" body="Invoices are issued from Payments once a fee is agreed." />
            ) : (
              <ul className="divide-y">
                {record.invoices.map((item) => (
                  <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0 truncate font-medium">{item.number}</span>
                    <span>
                      {formatMoney(item.amount, item.currency)} · {item.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function StatusCard({ record }: { record: CaseDetail }) {
  const { isSample } = useAdmin();
  const update = useServerFn(adminUpdateCaseStatus);
  const { run } = useAdminAction();
  const [status, setStatus] = useState(record.status);
  useEffect(() => setStatus(record.status), [record.status]);

  return (
    <Card title="Status" description="Every change needs the evidence it is based on. The client sees the new status, not your evidence note.">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Select value={status} onValueChange={setStatus} disabled={isSample}>
          <SelectTrigger aria-label="New status" className={`${inputClass} w-full`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CASE_STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ReasonDialog
          trigger="Change status"
          variant="cta"
          disabled={status === record.status}
          title={`Change status to “${statusLabel(status)}”?`}
          description="Record what this change is based on, for example a document received or a reference number from the bank or authority."
          reasonLabel="Evidence for this change"
          confirmLabel="Change status"
          onConfirm={(evidence) => run(() => update({ data: { caseId: record.id, status, evidence } }), "Status changed.")}
        />
      </div>
      <h3 className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">Status history</h3>
      {record.history.length === 0 ? (
        <p className="mt-2 text-[0.95rem] text-muted-foreground">No changes yet. The case is as the client submitted it.</p>
      ) : (
        <ol className="mt-3 divide-y">
          {record.history.map((item) => (
            <li key={item.id} className="py-3 first:pt-0 last:pb-0">
              <p className="font-medium">
                {statusLabel(item.from_status)} → {statusLabel(item.to_status)}
              </p>
              <p className="mt-1 break-words text-[0.95rem]">{item.evidence}</p>
              <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(item.created_at)}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function DetailsCard({ record }: { record: CaseDetail }) {
  const { isSample } = useAdmin();
  const save = useServerFn(adminUpdateCaseDetails);
  const { run, busy } = useAdminAction();
  const [officerName, setOfficerName] = useState(record.officer_name ?? "");
  const [officerRole, setOfficerRole] = useState(record.officer_role ?? "");
  const [agreedFee, setAgreedFee] = useState(record.agreed_fee ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(() => save({ data: { caseId: record.id, officerName, officerRole, agreedFee } }), "Case details saved.");
  }

  return (
    <Card title="Case officer and agreed fee" description="Shown to the client exactly as written.">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="officer-name" className="font-semibold">
            Case officer name
          </Label>
          <Input id="officer-name" maxLength={100} value={officerName} onChange={(e) => setOfficerName(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div>
          <Label htmlFor="officer-role" className="font-semibold">
            Role
          </Label>
          <Input id="officer-role" maxLength={100} value={officerRole} onChange={(e) => setOfficerRole(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="agreed-fee" className="font-semibold">
            Agreed fee
          </Label>
          <p id="agreed-fee-hint" className="mt-1 text-sm text-muted-foreground">
            The fee the client agreed to in writing. No “release” or withdrawal fees, and nothing about recovered amounts.
          </p>
          <Textarea id="agreed-fee" rows={3} maxLength={1000} value={agreedFee} onChange={(e) => setAgreedFee(e.target.value)} aria-describedby="agreed-fee-hint" className={`${area} mt-2`} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}

function TasksCard({ record }: { record: CaseDetail }) {
  const { isSample } = useAdmin();
  const add = useServerFn(adminAddTask);
  const setDone = useServerFn(adminSetTaskDone);
  const { run, busy } = useAdminAction();
  const [kind, setKind] = useState<"task" | "document_request">("task");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const done = await run(
      () => add({ data: { caseId: record.id, kind, title, detail, dueDate } }),
      kind === "task" ? "Task set." : "Documents requested.",
    );
    if (done) {
      setTitle("");
      setDetail("");
      setDueDate("");
    }
  }

  return (
    <Card title="Tasks and document requests" description="The client sees these under Next steps, with the deadline.">
      {record.tasks.length === 0 ? (
        <Empty title="Nothing set" body="Add a task or request documents below." />
      ) : (
        <ul className="divide-y">
          {record.tasks.map((task) => (
            <li key={task.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className={cn("font-medium", task.completed_at && "text-muted-foreground line-through")}>{task.title}</p>
                {task.detail ? <p className="text-[0.95rem] text-muted-foreground">{task.detail}</p> : null}
                <p className="mt-1 text-sm text-muted-foreground">
                  {task.kind === "document_request" ? "Document request" : "Task"} ·{" "}
                  {task.completed_at ? `Completed ${formatDate(task.completed_at)}` : task.due_date ? `Due ${formatDate(task.due_date)}` : "No deadline"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-10"
                disabled={isSample || busy}
                onClick={() => void run(() => setDone({ data: { taskId: task.id, done: !task.completed_at } }), "Task updated.")}
              >
                <Check aria-hidden="true" /> {task.completed_at ? "Reopen" : "Mark done"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="task-kind" className="font-semibold">
            Type
          </Label>
          <Select value={kind} onValueChange={(value) => setKind(value === "document_request" ? "document_request" : "task")}>
            <SelectTrigger id="task-kind" className={`${inputClass} mt-2 w-full`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="task">Task</SelectItem>
              <SelectItem value="document_request">Request documents</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="task-due" className="font-semibold">
            Deadline
          </Label>
          <Input id="task-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="task-title" className="font-semibold">
            What the client must do
          </Label>
          <Input id="task-title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputClass} mt-2`} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="task-detail" className="font-semibold">
            Extra detail (optional)
          </Label>
          <Textarea id="task-detail" rows={2} maxLength={1000} value={detail} onChange={(e) => setDetail(e.target.value)} className={`${area} mt-2`} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy}>
            {kind === "task" ? "Set task" : "Request documents"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function MessagesCard({ record }: { record: CaseDetail }) {
  const { isSample } = useAdmin();
  const reply = useServerFn(adminReply);
  const { run, busy } = useAdminAction();
  const [body, setBody] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run(() => reply({ data: { caseId: record.id, body } }), "Message sent.")) setBody("");
  }

  return (
    <Card title="Messages" description="The client sees your replies under the case officer's name and role.">
      {record.messages.length === 0 ? (
        <Empty title="No messages yet" body="Write to the client below." />
      ) : (
        <ol className="max-h-96 space-y-3 overflow-y-auto pr-1">
          {record.messages.map((message) => {
            const mine = message.sender === "officer";
            return (
              <li key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] rounded-2xl px-4 py-3", mine ? "bg-navy text-on-navy" : "border bg-mist")}>
                  <p className={cn("text-sm font-semibold", mine ? "text-teal" : "text-teal-deep")}>{mine ? "You" : record.client_name}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                  <p className={cn("mt-2 text-xs", mine ? "text-on-navy-muted" : "text-muted-foreground")}>{formatDateTime(message.created_at)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <form onSubmit={handleSubmit} className="mt-5 border-t pt-5">
        <Label htmlFor="reply-body" className="font-semibold">
          Reply to the client
        </Label>
        <p id="reply-hint" className="mt-1 text-sm text-muted-foreground">
          Never ask for passwords, PINs, one-time codes, card details, seed phrases, private keys or remote access.
        </p>
        <Textarea id="reply-body" rows={3} maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} aria-describedby="reply-hint" disabled={isSample} className={`${area} mt-2`} />
        <Button type="submit" variant="cta" className="mt-3 h-11" disabled={isSample || busy}>
          <Send aria-hidden="true" /> Send reply
        </Button>
      </form>
    </Card>
  );
}

function NotesCard({ record }: { record: CaseDetail }) {
  const { isSample } = useAdmin();
  const add = useServerFn(adminAddNote);
  const { run, busy } = useAdminAction();
  const [body, setBody] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await run(() => add({ data: { caseId: record.id, body } }), "Note saved.")) setBody("");
  }

  return (
    <Card
      title="Private notes"
      description={
        <span className="inline-flex items-center gap-1.5">
          <Lock aria-hidden="true" className="size-4" /> Never shown to the client.
        </span>
      }
    >
      {record.notes.length === 0 ? (
        <Empty title="No notes" body="Notes you add here stay in the admin dashboard." />
      ) : (
        <ul className="divide-y">
          {record.notes.map((note) => (
            <li key={note.id} className="py-3 first:pt-0 last:pb-0">
              <p className="whitespace-pre-wrap break-words">{note.body}</p>
              <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(note.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="mt-5 border-t pt-5">
        <Label htmlFor="note-body" className="font-semibold">
          Add a note
        </Label>
        <Textarea id="note-body" rows={3} maxLength={4000} required value={body} onChange={(e) => setBody(e.target.value)} disabled={isSample} className={`${area} mt-2`} />
        <Button type="submit" variant="outline" className="mt-3 h-11" disabled={isSample || busy}>
          Save note
        </Button>
      </form>
    </Card>
  );
}
