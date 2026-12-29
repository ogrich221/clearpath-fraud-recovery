import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { DocumentButton } from "@/components/admin/DocumentButton";
import { AdminTitle, DataState, Empty, Pager, tableWrap } from "@/components/admin/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminQuery } from "@/hooks/use-admin";
import { SAMPLE_DOCUMENTS } from "@/lib/admin-sample";
import { adminListDocuments } from "@/lib/admin.functions";
import { formatBytes, formatDateTime } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/admin/documents")({
  head: () => ({ meta: [{ title: "Documents | Fundora Recovery admin" }] }),
  component: DocumentsPage,
});

function DocumentsPage() {
  const [page, setPage] = useState(0);
  const load = useServerFn(adminListDocuments);
  const query = useAdminQuery(["documents", page], () => load({ data: { page } }), () => ({ rows: SAMPLE_DOCUMENTS, total: SAMPLE_DOCUMENTS.length }));

  return (
    <>
      <AdminTitle
        title="Documents"
        intro="Files clients have uploaded. Each download uses a one-minute link and is recorded in the audit log."
      />
      <DataState query={query}>
        {(data) =>
          data.rows.length === 0 ? (
            <Empty title="No documents yet" body="Files appear here when clients upload them. Request documents from a case page." />
          ) : (
            <>
              <div className={tableWrap}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>File</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Case</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.rows.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="max-w-64 truncate font-semibold">{doc.file_name}</TableCell>
                        <TableCell>{doc.client_name}</TableCell>
                        <TableCell>
                          {doc.case_id && doc.case_reference ? (
                            <Link to="/admin/cases/$caseId" params={{ caseId: doc.case_id }} className="font-semibold text-teal-deep underline-offset-4 hover:underline">
                              {doc.case_reference}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{formatBytes(doc.size_bytes)}</TableCell>
                        <TableCell className="whitespace-nowrap">{formatDateTime(doc.created_at)}</TableCell>
                        <TableCell className="text-right">
                          <DocumentButton documentId={doc.id} fileName={doc.file_name} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pager page={page} total={data.total} onPage={setPage} />
            </>
          )
        }
      </DataState>
    </>
  );
}
