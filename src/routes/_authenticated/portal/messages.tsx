import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquare, Send, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";

import { EmptyState, InlineError, PageTitle, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePortal } from "@/hooks/use-portal";
import { messageSchema } from "@/lib/claim-schema";
import { formatDateTime } from "@/lib/portal-data";
import { sendClientMessage } from "@/lib/portal.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/portal/messages")({
  head: () => ({ meta: [{ title: "Messages | Fundora Recovery client area" }] }),
  component: Messages,
});

function Messages() {
  const { data, isSample, refresh } = usePortal();
  const record = data.caseRecord;
  const [body, setBody] = useState("");
  const [failure, setFailure] = useState<string | null>(null);

  const send = useServerFn(sendClientMessage);
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: async (result) => {
      if (!result.ok) {
        setFailure("Your message could not be sent. It is still in the box below — please try again.");
        return;
      }
      setBody("");
      await refresh();
    },
    onError: () => setFailure("Your message could not be sent. It is still in the box below — please try again."),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record) return;
    setFailure(null);
    const parsed = messageSchema.safeParse({ caseId: record.id, body });
    if (!parsed.success) {
      setFailure(parsed.error.issues[0]?.message ?? "Please check your message.");
      return;
    }
    mutation.mutate({ data: parsed.data });
  }

  if (!record) {
    return (
      <>
        <PageTitle title="Messages" intro="Your conversation with your case officer." />
        <Panel title="Conversation">
          <EmptyState
            icon={MessageSquare}
            title="Messages open once you submit a claim"
            body="A case officer is assigned after your claim is reviewed. Until then, you can reach us through the Contact page."
            action={
              <Button asChild variant="cta" size="xl">
                <Link to="/portal/case">Submit my claim</Link>
              </Button>
            }
          />
        </Panel>
      </>
    );
  }

  const officerName = record.officer_name ?? "Fundora Recovery team";
  const officerRole = record.officer_role ?? "Case officer";

  return (
    <>
      <PageTitle title="Messages" intro={`Your conversation about case ${record.reference}.`} />
      <div className="space-y-6">
        <section
          aria-label="Your case officer"
          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft"
        >
          <span className="grid size-12 place-content-center rounded-full bg-teal-wash text-teal-deep">
            <UserRound aria-hidden="true" className="size-6" />
          </span>
          {record.officer_name ? (
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Your case officer</p>
              <p className="truncate text-lg font-semibold">{record.officer_name}</p>
              <p className="text-[0.95rem] text-muted-foreground">{officerRole}</p>
            </div>
          ) : (
            <div className="min-w-0">
              <p className="text-lg font-semibold">No case officer assigned yet</p>
              <p className="text-[0.95rem] text-muted-foreground">
                Their name and role will appear here once your claim has been reviewed. You can still send a
                message now.
              </p>
            </div>
          )}
        </section>

        <Panel title="Conversation">
          {data.messages.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No messages yet"
              body="Write to us below. Replies from your case officer will appear here."
            />
          ) : (
            <ol className="space-y-4">
              {data.messages.map((message) => {
                const mine = message.sender === "client";
                return (
                  <li key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%]",
                        mine ? "bg-navy text-on-navy" : "border bg-mist",
                      )}
                    >
                      <p className={cn("text-sm font-semibold", mine ? "text-teal" : "text-teal-deep")}>
                        {mine ? "You" : `${officerName} · ${officerRole}`}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
                      <p className={cn("mt-2 text-xs", mine ? "text-on-navy-muted" : "text-muted-foreground")}>
                        {formatDateTime(message.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 border-t pt-6">
            <Label htmlFor="message-body" className="text-base font-semibold">
              Write a message
            </Label>
            <p id="message-body-hint" className="mt-1 text-sm text-muted-foreground">
              Never include passwords, PINs, one-time codes, card numbers or seed phrases.
            </p>
            <Textarea
              id="message-body"
              rows={4}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-describedby="message-body-hint"
              disabled={isSample}
              className="mt-2 border-input bg-background text-base md:text-base"
            />
            <InlineError message={failure} />
            <Button
              type="submit"
              variant="cta"
              size="xl"
              disabled={isSample || mutation.isPending}
              className="mt-4 w-full sm:w-auto"
            >
              <Send aria-hidden="true" /> {mutation.isPending ? "Sending…" : "Send message"}
            </Button>
            {isSample ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Messaging is switched off while sample data is shown.
              </p>
            ) : null}
          </form>
        </Panel>
      </div>
    </>
  );
}
