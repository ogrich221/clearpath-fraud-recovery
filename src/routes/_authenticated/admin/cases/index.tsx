import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AdminTitle, Badge, DataState, Empty, ExportButton, Pager, inputClass, tableWrap } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_CASES } from "@/lib/admin-sample";
import { adminExport, adminListCases } from "@/lib/admin.functions";
import { CASE_STATUSES, statusLabel } from "@/lib/claim-schema";
import { formatDate, formatMoney } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/cases/")({
  validateSearch: (s: Record<string, unknown>): { q?: string; status?: string; page?: number } => {
    const q = s["q"];
    const status = s["status"];
    const page = Number(s["page"]);
    return {
      ...(typeof q === "string" && q ? { q: q.slice(0, 40) } : {}),
      ...(typeof status === "string" && status ? { status } : {}),
      ...(Number.isInteger(page) && page > 0 ? { page } : {}),
    };
  },
  head: () => ({ meta: [{ title: "Cases | Fundora Recovery admin" }] }),
  component: CasesPage,
});

function CasesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = search.q ?? "";
  const status = search.status ?? "";
  const page = search.page ?? 0;
  const [draft, setDraft] = useState(q);
  const load = useServerFn(adminListCases);
  const exportRows = useServerFn(adminExport);
  const { run, busy } = useAdminAction();
  const query = useAdminQuery(
    ["cases", q, status, page],
    () => load({ data: { search: q, status, page } }),
    () => {
      const rows = SAMPLE_CASES.filter(
        (row) => (!status || row.status === status) && (!q || row.reference.toLowerCase().includes(q.toLowerCase())),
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
        title="Cases"
        intro="Open a case to change its status, set tasks, request documents or add private notes."
        actions={
          <ExportButton
            busy={busy}
            onExport={() =>
              void run(async () => {
                const { rows } = await exportRows({ data: { kind: "cases" } });
                downloadCsv("fundora-cases.csv", rows);
              }, "Export recorded in the audit log.")
            }
          />
        }
      />
      <form onSubmit={handleSearch} className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_15rem_auto]">
        <div>
          <Label htmlFor="cases-search" className="sr-only">
            Search by reference number
          </Label>
          <Input id="cases-search" type="search" placeholder="Search by reference number" value={draft} onChange={(e) => setDraft(e.target.value)} className={inputClass} />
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
            {CASE_STATUSES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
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
              title={q || status ? "No cases match that search" : "No cases yet"}
              body={q || status ? "Try a different reference or status." : "Cases appear here when a client submits a claim."}
            />
          ) : (
            <>
              <div className={tableWrap}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reference</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Scam type</TableHead>
                      <TableHead>Amount lost</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Reported</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <Link
                            to="/admin/cases/$caseId"
                            params={{ caseId: row.id }}
                            className="font-semibold text-teal-deep underline-offset-4 hover:underline"
                          >
                            {row.reference}
                          </Link>
                        </TableCell>
                        <TableCell>{row.client_name}</TableCell>
                        <TableCell>{row.scam_type}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatMoney(row.amount_lost, row.currency)}</TableCell>
                        <TableCell>
                          <Badge tone={row.status === "closed" ? "plain" : row.status === "submitted" || row.status === "under_review" ? "warn" : "good"}>
                            {statusLabel(row.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatDate(row.date_reported)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager page={page} total={data.total} onPage={(next) => void navigate({ to: ".", search: (prev) => ({ ...prev, page: next }) })} />
            </>
          )
        }
      </DataState>
    </>
  );
}
