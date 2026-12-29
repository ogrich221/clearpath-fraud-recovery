import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";

interface AdminValue {
  /** True while made-up, labelled records are shown instead of real ones. Changes are switched off. */
  isSample: boolean;
  setSample: (value: boolean) => void;
}

const AdminContext = createContext<AdminValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [isSample, setSample] = useState(false);
  return <AdminContext.Provider value={{ isSample, setSample }}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside the admin dashboard.");
  return value;
}

/** Reads from the server, or from sample data while the design preview is on. */
export function useAdminQuery<T>(key: unknown[], real: () => Promise<T>, sample: () => T) {
  const { isSample } = useAdmin();
  return useQuery({
    queryKey: ["admin", isSample ? "sample" : "live", ...key],
    queryFn: isSample ? async () => sample() : real,
    staleTime: 15_000,
    retry: false,
  });
}

function friendly(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/forbidden|unauthorized/i.test(message)) return "Your admin session has ended. Please sign in again.";
  if (!message || message.startsWith("[") || message.startsWith("{")) return "Please check the details and try again.";
  return message;
}

/** Runs one admin change, refreshes what is on screen and reports the outcome. */
export function useAdminAction() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>, success: string): Promise<boolean> {
    setBusy(true);
    try {
      const result = await work();
      if (result && typeof result === "object" && "ok" in result && result.ok === false) {
        toast.error("message" in result && typeof result.message === "string" ? result.message : "That could not be completed.");
        return false;
      }
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(success);
      return true;
    } catch (error) {
      toast.error(friendly(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy };
}

/** Turns rows into a CSV file and downloads it. */
export function downloadCsv(name: string, rows: Record<string, string | number | null>[]) {
  const first = rows[0];
  if (!first) {
    toast.info("There is nothing to export yet.");
    return;
  }
  const columns = Object.keys(first);
  const cell = (value: string | number | null | undefined) => {
    const raw = value === null || value === undefined ? "" : String(value);
    // A leading = + - @ would be run as a formula by spreadsheet apps.
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [columns.map(cell).join(","), ...rows.map((row) => columns.map((column) => cell(row[column])).join(","))];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
