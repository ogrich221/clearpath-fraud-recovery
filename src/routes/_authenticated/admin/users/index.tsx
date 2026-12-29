import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Search, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminTitle, Badge, DataState, Empty, ExportButton, Pager, ReasonDialog, inputClass, tableWrap } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv, useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_USERS } from "@/lib/admin-sample";
import { USER_STATUS_LABELS, type UserStatus } from "@/lib/admin-types";
import { adminExport, adminInviteUser, adminListUsers, adminUserAction } from "@/lib/admin.functions";
import { formatDate, formatMoney } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/users/")({
  validateSearch: (s: Record<string, unknown>): { q?: string; status?: string; page?: number } => {
    const q = s["q"];
    const status = s["status"];
    const page = Number(s["page"]);
    return {
      ...(typeof q === "string" && q ? { q: q.slice(0, 100) } : {}),
      ...(typeof status === "string" && status ? { status } : {}),
      ...(Number.isInteger(page) && page > 0 ? { page } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Users | Fundora Recovery admin" }] }),
  component: UsersPage,
});

const STATUS_TONES: Record<UserStatus, "good" | "warn" | "bad" | "plain"> = {
  active: "good",
  pending_approval: "warn",
  suspended: "bad",
  invited: "plain",
  unconfirmed: "plain",
  deletion_requested: "warn",
};

function UsersPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { isSample } = useAdmin();
  const q = search.q ?? "";
  const status = search.status ?? "";
  const page = search.page ?? 0;
  const [draft, setDraft] = useState(q);

  const load = useServerFn(adminListUsers);
  const exportRows = useServerFn(adminExport);
  const act = useServerFn(adminUserAction);
  const { run, busy } = useAdminAction();
  const query = useAdminQuery(
    ["users", q, status, page],
    () => load({ data: { search: q, status, page } }),
    () => {
      const rows = SAMPLE_USERS.filter(
        (row) =>
          (!status || row.status === status) &&
          (!q || `${row.full_name} ${row.email} ${row.country}`.toLowerCase().includes(q.toLowerCase())),
      );
      return { rows, total: rows.length };
    },
  );

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate({ to: ".", search: { ...(draft.trim() ? { q: draft.trim() } : {}), ...(status ? { status } : {}) } });
  }

  return (
    <>
      <AdminTitle
        title="Users"
        intro="Clients with an account. You can never see a client's password or sign in as them."
        actions={
          <>
            <ExportButton
              busy={busy}
              onExport={() =>
                void run(async () => {
                  const { rows } = await exportRows({ data: { kind: "users" } });
                  downloadCsv("fundora-users.csv", rows);
                }, "Export recorded in the audit log.")
              }
            />
            <InviteUser />
          </>
        }
      />

      <form onSubmit={handleSearch} className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto]">
        <div>
          <Label htmlFor="users-search" className="sr-only">
            Search by name, email or country
          </Label>
          <Input
            id="users-search"
            type="search"
            placeholder="Search by name, email or country"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={inputClass}
          />
        </div>
        <Select
          value={status || "all"}
          onValueChange={(value) =>
            void navigate({ to: ".", search: { ...(q ? { q } : {}), ...(value === "all" ? {} : { status: value }) } })
          }
        >
          <SelectTrigger aria-label="Filter by status" className={`${inputClass} w-full`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {(Object.keys(USER_STATUS_LABELS) as UserStatus[]).map((key) => (
              <SelectItem key={key} value={key}>
                {USER_STATUS_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="default" className="h-11">
          <Search aria-hidden="true" /> Search
        </Button>
      </form>

      <DataState query={query}>
        {(data) =>
          data.rows.length === 0 ? (
            <Empty
              title={q || status ? "No clients match that search" : "No clients yet"}
              body={q || status ? "Try a different name, email or status." : "Clients appear here when they start a claim or accept an invitation."}
            />
          ) : (
            <>
              <div className={tableWrap}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Fee for services</TableHead>
                      <TableHead>Date joined</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-semibold">{row.full_name || "Name not given"}</TableCell>
                        <TableCell>{row.email}</TableCell>
                        <TableCell>{row.country || "—"}</TableCell>
                        <TableCell>
                          <Badge tone={STATUS_TONES[row.status]}>{USER_STATUS_LABELS[row.status]}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-medium">
                          {row.service_fee
                            ? formatMoney(row.service_fee.balance, row.service_fee.currency)
                            : "$0.00"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(row.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-3">
                            {row.status === "pending_approval" ? (
                              <ReasonDialog
                                trigger={<span className="font-semibold text-teal-deep">Approve</span>}
                                title={`Approve ${row.full_name || row.email}?`}
                                description="This client will be granted access to their profile and portal."
                                confirmLabel="Approve"
                                onConfirm={(reason) =>
                                  run(() => act({ data: { userId: row.id, action: "approve", reason } }), "Client account approved.")
                                }
                              />
                            ) : null}
                            <Link
                              to="/admin/users/$userId"
                              params={{ userId: row.id }}
                              className="font-semibold text-teal-deep underline-offset-4 hover:underline"
                            >
                              View<span className="sr-only"> {row.full_name}</span>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager
                page={page}
                total={data.total}
                onPage={(next) => void navigate({ to: ".", search: (prev) => ({ ...prev, page: next }) })}
              />
            </>
          )
        }
      </DataState>
      {isSample ? null : (
        <p className="mt-4 text-sm text-muted-foreground">Every export is recorded in the audit log.</p>
      )}
    </>
  );
}

function InviteUser() {
  const { isSample } = useAdmin();
  const invite = useServerFn(adminInviteUser);
  const { run, busy } = useAdminAction();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const done = await run(() => invite({ data: { email, fullName } }), "Invitation sent.");
    if (done) {
      setOpen(false);
      setEmail("");
      setFullName("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="cta" className="h-11" disabled={isSample}>
          <UserPlus aria-hidden="true" /> Invite client
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a client</DialogTitle>
          <DialogDescription>
            They receive an email with a link to choose their own password. You never see it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="invite-name" className="font-semibold">
              Full name
            </Label>
            <Input id="invite-name" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <div>
            <Label htmlFor="invite-email" className="font-semibold">
              Email address
            </Label>
            <Input id="invite-email" type="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <DialogFooter>
            <Button type="submit" variant="cta" className="h-11" disabled={busy}>
              {busy ? "Sending…" : "Send invitation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
