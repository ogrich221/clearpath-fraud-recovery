import { describe, expect, it } from "vitest";

import { hasConfirmedEmail } from "@/lib/client-access";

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
