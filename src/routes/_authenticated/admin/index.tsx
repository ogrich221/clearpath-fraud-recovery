import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FileText, FolderClock, MessageSquare, TriangleAlert, UserMinus, Users, type LucideIcon } from "lucide-react";

import { AdminTitle, Card, DataState, Empty } from "@/components/admin/ui";
import { useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_OVERVIEW } from "@/lib/admin-sample";
import { auditLabel } from "@/lib/admin-types";
import { adminOverview } from "@/lib/admin.functions";
import { formatDateTime } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Overview | Fundora Recovery admin" }] }),
  component: Overview,
});

function Overview() {
  const load = useServerFn(adminOverview);
  const query = useAdminQuery(["overview"], () => load(), () => SAMPLE_OVERVIEW);

  return (
    <>
      <AdminTitle title="Overview" intro="What needs your attention today." />
      <DataState query={query}>
        {(data) => {
          const stats: { label: string; value: number; icon: LucideIcon; to: "/admin/users" | "/admin/cases" | "/admin/messages" | "/admin/complaints" }[] = [
            { label: "Total users", value: data.total_users, icon: Users, to: "/admin/users" },
            { label: "Open cases", value: data.open_cases, icon: FileText, to: "/admin/cases" },
            { label: "Cases awaiting action", value: data.awaiting_action, icon: FolderClock, to: "/admin/cases" },
            { label: "Unanswered messages", value: data.unanswered_messages, icon: MessageSquare, to: "/admin/messages" },
            { label: "Open complaints", value: data.open_complaints, icon: TriangleAlert, to: "/admin/complaints" },
            { label: "Deletion requests", value: data.pending_deletions, icon: UserMinus, to: "/admin/users" },
          ];
          return (
            <div className="space-y-6">
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {stats.map((stat) => (
                  <li key={stat.label}>
                    <Link
                      to={stat.to}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft transition-colors duration-200 hover:border-teal-deep"
                    >
                      <span>
                        <span className="block text-sm font-medium text-muted-foreground">{stat.label}</span>
                        <span className="mt-1 block font-display text-4xl font-semibold">{stat.value}</span>
                      </span>
                      <span className="grid size-12 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                        <stat.icon aria-hidden="true" className="size-6" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <Card
                title="Recent activity"
                description="The latest entries in the audit log."
                action={
                  <Link to="/admin/audit" className="font-semibold text-teal-deep underline-offset-4 hover:underline">
                    Open audit log
                  </Link>
                }
              >
                {data.recent.length === 0 ? (
                  <Empty title="No activity yet" body="Admin actions will be listed here as they happen." />
                ) : (
                  <ul className="divide-y">
                    {data.recent.map((entry) => (
                      <li key={entry.seq} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
                        <p className="min-w-0 break-words font-medium">
                          {auditLabel(entry.action)}
                          {entry.reason ? <span className="font-normal text-muted-foreground"> — {entry.reason}</span> : null}
                        </p>
                        <p className="text-sm text-muted-foreground">{formatDateTime(entry.created_at)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          );
        }}
      </DataState>
    </>
  );
}
