import { describe, expect, it } from "vitest";

import { canAccessClientPortal, hasConfirmedEmail } from "@/lib/client-access";

describe("client email confirmation", () => {
  it("allows an account with a confirmed email address", () => {
    expect(hasConfirmedEmail({ email_confirmed_at: "2026-12-29T12:00:00Z" })).toBe(true);
  });

  it("refuses an account whose email has not been confirmed", () => {
    expect(hasConfirmedEmail({ email_confirmed_at: null })).toBe(false);
  });

  it("refuses a missing user or confirmation timestamp", () => {
    expect(hasConfirmedEmail(null)).toBe(false);
    expect(hasConfirmedEmail({})).toBe(false);
  });
});

describe("client portal approval gate", () => {
  const confirmed = { email_confirmed_at: "2026-12-29T12:00:00Z" };

  it("allows a confirmed, approved, unsuspended client", () => {
    expect(canAccessClientPortal(confirmed, { approved: true, suspended: false })).toBe(true);
  });

  it("blocks a confirmed client awaiting admin approval", () => {
    expect(canAccessClientPortal(confirmed, { approved: false, suspended: false })).toBe(false);
    expect(canAccessClientPortal(confirmed, null)).toBe(false);
  });

  it("blocks a suspended client even if previously approved", () => {
    expect(canAccessClientPortal(confirmed, { approved: true, suspended: true })).toBe(false);
  });
});
