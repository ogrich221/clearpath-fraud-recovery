import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight } from "lucide-react";

import { AdminTitle, Badge, DataState, Empty } from "@/components/admin/ui";
import { useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_CONVERSATIONS } from "@/lib/admin-sample";
import { adminListConversations } from "@/lib/admin.functions";
import { formatDateTime } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  head: () => ({ meta: [{ title: "Messages | Fundora Recovery admin" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  const load = useServerFn(adminListConversations);
  const query = useAdminQuery(["conversations"], () => load(), () => SAMPLE_CONVERSATIONS);

  return (
    <>
      <AdminTitle title="Messages" intro="Conversations with clients. Those waiting for your reply are listed first." />
      <DataState query={query}>
        {(rows) =>
          rows.length === 0 ? (
            <Empty title="No conversations yet" body="A conversation starts when a client writes, or when you message them from their case page." />
          ) : (
            <ul className="space-y-3">
              {rows.map((row) => (
                <li key={row.case_id}>
                  <Link
                    to="/admin/cases/$caseId"
                    params={{ caseId: row.case_id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft transition-colors duration-200 hover:border-teal-deep"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{row.client_name}</span>
                        <span className="text-sm text-muted-foreground">{row.reference}</span>
                        {row.last_sender === "client" ? <Badge tone="warn">Awaiting your reply</Badge> : <Badge>Replied</Badge>}
                      </span>
                      <span className="mt-1.5 block truncate text-[0.95rem] text-muted-foreground">
                        {row.last_sender === "client" ? "" : "You: "}
                        {row.last_body}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">{formatDateTime(row.last_at)}</span>
                    </span>
                    <ArrowRight aria-hidden="true" className="size-5 text-teal-deep" />
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </DataState>
    </>
  );
}
