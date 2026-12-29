import { describe, expect, it } from "vitest";

import { EMPTY_SERVICE_FEE, applyServiceFeeAdjustment, parseServiceFee } from "@/lib/service-fee";

describe("service fee adjustments", () => {
  it("adds and minuses fees accurately without dropping below zero", () => {
    const added = applyServiceFeeAdjustment(EMPTY_SERVICE_FEE, {
      operation: "add",
      amount: 250.5,
      currency: "USD",
      description: "Fee for services",
      now: "2026-12-29T10:00:00Z",
      id: "fee-1",
    });
    expect(added.balance).toBe(250.5);
    expect(added.entries).toHaveLength(1);

    const reduced = applyServiceFeeAdjustment(added, {
      operation: "minus",
      amount: 100.25,
      currency: "USD",
      description: "Partial fee credit",
      now: "2026-12-29T10:05:00Z",
      id: "fee-2",
    });
    expect(reduced.balance).toBe(150.25);
    expect(reduced.entries[0]?.operation).toBe("minus");

    const floored = applyServiceFeeAdjustment(reduced, {
      operation: "minus",
      amount: 500,
      currency: "USD",
      description: "Full waiver",
      now: "2026-12-29T10:10:00Z",
      id: "fee-3",
    });
    expect(floored.balance).toBe(0);
  });

  it("parses malformed metadata safely", () => {
    expect(parseServiceFee(null)).toEqual(EMPTY_SERVICE_FEE);
    expect(parseServiceFee({ balance: -10, currency: "INVALID" })).toEqual(EMPTY_SERVICE_FEE);
  });
});
