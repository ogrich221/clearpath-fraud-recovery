import { describe, expect, it } from "vitest";

import { canAccessAdmin, type AdminGate } from "@/lib/admin-access";

const gate = (overrides: Partial<AdminGate> = {}): AdminGate => ({
  has_role: true,
  email_confirmed: true,
  verified: true,
  ...overrides,
});

describe("administrator access", () => {
  it("allows the administrator with a confirmed email, without a two-factor requirement", () => {
    expect(canAccessAdmin(gate())).toBe(true);
  });

  it("refuses an administrator whose email is not confirmed", () => {
    expect(canAccessAdmin(gate({ email_confirmed: false, verified: false }))).toBe(false);
  });

  it("refuses a client even when their email is confirmed", () => {
    expect(canAccessAdmin(gate({ has_role: false, verified: false }))).toBe(false);
  });
});
