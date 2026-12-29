import { describe, expect, it } from "vitest";

import { CASE_STATUSES, claimDetailsSchema, documentProblem, messageSchema, startClaimSchema } from "@/lib/claim-schema";
import { SAMPLE_PORTAL_DATA } from "@/lib/portal-data";

const claim = {
  scamType: "Romance scam",
  incidentDate: "2026-11-01",
  amountLost: 1200,
  currency: "USD",
  summary: "I sent money by bank transfer to someone I met online.",
};

describe("client claim rules", () => {
  it("accepts a plain claim", () => {
    expect(claimDetailsSchema.safeParse(claim).success).toBe(true);
  });

  it("refuses a card number in the claim summary and in messages", () => {
    const withCard = "My card is 4111 1111 1111 1111";
    expect(claimDetailsSchema.safeParse({ ...claim, summary: withCard }).success).toBe(false);
    expect(
      messageSchema.safeParse({ caseId: "00000000-0000-4000-8000-000000000002", body: withCard }).success,
    ).toBe(false);
  });

  it("refuses a negative amount and a future date", () => {
    expect(claimDetailsSchema.safeParse({ ...claim, amountLost: -1 }).success).toBe(false);
    expect(claimDetailsSchema.safeParse({ ...claim, incidentDate: "2999-01-01" }).success).toBe(false);
  });

  it("needs consent, 6-digit PIN, and personal and contact details to open an account", () => {
    const details = {
      firstName: "Test",
      lastName: "Person",
      country: "United States",
      email: "test@example.com",
      phone: "+1 555 0100",
      password: "a-new-password",
      profilePin: "482910",
      consent: true,
    };
    expect(startClaimSchema.safeParse(details).success).toBe(true);
    expect(startClaimSchema.safeParse({ ...details, firstName: "" }).success).toBe(false);
    expect(startClaimSchema.safeParse({ ...details, lastName: "" }).success).toBe(false);
    expect(startClaimSchema.safeParse({ ...details, profilePin: "12345" }).success).toBe(false);
    expect(startClaimSchema.safeParse({ ...details, profilePin: "12ab56" }).success).toBe(false);
    expect(startClaimSchema.safeParse({ ...details, consent: false }).success).toBe(false);
    expect(startClaimSchema.safeParse({ ...details, phone: "" }).success).toBe(false);
  });

  it("lists the six case stages in the agreed order", () => {
    expect(CASE_STATUSES.map((stage) => stage.label)).toEqual([
      "Submitted",
      "Under Review",
      "Evidence Needed",
      "Dispute or Report Filed",
      "Awaiting Response",
      "Closed",
    ]);
  });

  it("limits uploads to 10 MB documents and images", () => {
    expect(documentProblem({ size: 1000, type: "application/pdf" })).toBeNull();
    expect(documentProblem({ size: 11 * 1024 * 1024, type: "application/pdf" })).not.toBeNull();
    expect(documentProblem({ size: 1000, type: "application/x-msdownload" })).not.toBeNull();
  });

  it("labels every sample record as a sample", () => {
    expect(SAMPLE_PORTAL_DATA.caseRecord?.reference).toContain("SAMPLE");
    expect(SAMPLE_PORTAL_DATA.profile?.full_name).toContain("Sample");
    for (const message of SAMPLE_PORTAL_DATA.messages) expect(message.body).toContain("Sample");
  });
});
