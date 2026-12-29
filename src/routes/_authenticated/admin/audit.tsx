import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { AdminTitle, DataState, Empty, ExportButton, Pager, inputClass, tableWrap } from "@/components/admin/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_AUDIT } from "@/lib/admin-sample";
import { AUDIT_LABELS, auditLabel } from "@/lib/admin-types";
import { adminExport, adminListAudit } from "@/lib/admin.functions";
import { formatDateTime } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({ meta: [{ title: "Audit Log | Fundora Recovery admin" }] }),
  component: AuditPageView,
});

function AuditPageView() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(0);
  const load = useServerFn(adminListAudit);
  const exportRows = useServerFn(adminExport);
  const { run, busy } = useAdminAction();
  const query = useAdminQuery(["audit", action, page], () => load({ data: { action, page } }), () => {
    const rows = SAMPLE_AUDIT.rows.filter((row) => !action || row.action === action);
    return { ...SAMPLE_AUDIT, rows, total: rows.length };
  });

  return (
    <>
      <AdminTitle
        title="Audit Log"
        intro="Every admin action, with its reason. Entries cannot be edited or deleted, and each is sealed to the one before it."
        actions={
          <ExportButton
            busy={busy}
            onExport={() =>
              void run(async () => {
                const { rows } = await exportRows({ data: { kind: "audit" } });
                downloadCsv("fundora-audit-log.csv", rows);
              }, "Export recorded in the audit log.")
            }
          />
        }
      />
      <div className="mb-5 max-w-sm">
        <Select
          value={action || "all"}
          onValueChange={(value) => {
            setAction(value === "all" ? "" : value);
            setPage(0);
          }}
        >
          <SelectTrigger aria-label="Filter by action" className={`${inputClass} w-full`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {Object.entries(AUDIT_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataState query={query}>
        {(data) => (
          <>
            <div
              role="status"
              className={`mb-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl p-4 text-[0.95rem] font-medium ${data.integrity.ok ? "bg-teal-wash" : "border border-destructive text-destructive"}`}
            >
              {data.integrity.ok ? (
                <>
                  <ShieldCheck aria-hidden="true" className="size-5 text-teal-deep" />
                  <span>Log intact — all {data.integrity.checked} entries verified against their seals.</span>
                </>
              ) : (
                <>
                  <ShieldAlert aria-hidden="true" className="size-5" />
                  <span>Warning: the seal is broken at entry {data.integrity.broken_at}. The log may have been altered.</span>
                </>
              )}
            </div>
            {data.rows.length === 0 ? (
              <Empty title="No entries" body={action ? "No entries of that kind yet." : "Admin actions will be listed here as they happen."} />
            ) : (
              <>
                <div className={tableWrap}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>No.</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>On</TableHead>
                        <TableHead>Reason or evidence</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.rows.map((row) => (
                        <TableRow key={row.seq}>
                          <TableCell>{row.seq}</TableCell>
                          <TableCell className="whitespace-nowrap">{formatDateTime(row.created_at)}</TableCell>
                          <TableCell className="font-semibold">{auditLabel(row.action)}</TableCell>
                          <TableCell className="max-w-48 truncate text-sm">
                            {row.target_type ? `${row.target_type}: ${row.target_id}` : "—"}
                          </TableCell>
                          <TableCell className="max-w-80 whitespace-normal break-words text-sm">{row.reason || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Pager page={page} total={data.total} onPage={setPage} />
              </>
            )}
          </>
        )}
      </DataState>
    </>
  );
}
