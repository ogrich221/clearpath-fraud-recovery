import { describe, expect, it } from "vitest";

import { SAMPLE_AUDIT, SAMPLE_CASES, SAMPLE_COMPLAINTS, SAMPLE_INVOICES, SAMPLE_USERS, sampleCase } from "@/lib/admin-sample";
import { auditLabel } from "@/lib/admin-types";

describe("admin dashboard rules", () => {
  it("labels every sample record as a sample", () => {
    for (const user of SAMPLE_USERS) expect(user.full_name).toContain("Sample");
    for (const item of SAMPLE_CASES) expect(item.reference).toContain("SAMPLE");
    for (const item of SAMPLE_INVOICES) expect(item.number).toContain("SAMPLE");
    for (const item of SAMPLE_COMPLAINTS) expect(item.reference).toContain("SAMPLE");
  });

  it("gives every sample status change its evidence", () => {
    const first = SAMPLE_CASES[0];
    expect(first).toBeDefined();
    for (const change of sampleCase(first?.id ?? "").history) expect(change.evidence.length).toBeGreaterThanOrEqual(10);
  });

  it("describes audit entries in plain words, including ones that did not complete", () => {
    expect(auditLabel("data_exported")).toBe("Data exported");
    expect(auditLabel("user_suspended_failed")).toBe("Client suspended — did not complete");
    for (const row of SAMPLE_AUDIT.rows) expect(auditLabel(row.action)).not.toBe(row.action);
  });
});
