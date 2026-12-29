import type { PortalData } from "./portal-data";

export interface TeamUpdate {
  id: string;
  kind: "message" | "step" | "invoice" | "receipt";
  title: string;
  detail: string;
  at: string;
  to: "/portal/messages" | "/portal/case" | "/portal/documents" | "/portal/payments";
}

type UpdateSource = Pick<PortalData, "messages" | "steps" | "invoices">;

/** What the team has recorded for the client, newest first. The client's own messages are never listed. */
export function teamUpdates(data: UpdateSource, limit = 5): TeamUpdate[] {
  const updates: TeamUpdate[] = [
    ...data.messages
      .filter((message) => message.sender === "officer")
      .map((message) => ({
        id: `message-${message.id}`,
        kind: "message" as const,
        title: "New message from your case officer",
        detail: message.body,
        at: message.created_at,
        to: "/portal/messages" as const,
      })),
    ...data.steps.map((step) => ({
      id: `step-${step.id}`,
      kind: "step" as const,
      title: step.kind === "document_request" ? "Documents requested" : "New step for you",
      detail: step.title,
      at: step.created_at,
      to: step.kind === "document_request" ? ("/portal/documents" as const) : ("/portal/case" as const),
    })),
    ...data.invoices.map((item) => ({
      id: `invoice-${item.id}`,
      kind: item.kind === "receipt" ? ("receipt" as const) : ("invoice" as const),
      title: item.kind === "receipt" ? "Receipt issued" : "Invoice issued",
      detail: `${item.number} · ${item.description}`,
      at: item.created_at,
      to: "/portal/payments" as const,
    })),
  ];
  return updates.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

/** True when the newest message is from the case officer, so a reply may be expected from the client. */
export function replyWaiting(messages: Pick<PortalData["messages"][number], "sender">[]): boolean {
  return messages[messages.length - 1]?.sender === "officer";
}
