import { describe, expect, it } from "vitest";

import { consultationSchema } from "@/lib/contact-schema";

const valid = {
  name: "Alex Morgan",
  email: "alex@example.com",
  scamType: "Bank fraud" as const,
  message: "I sent two transfers to someone pretending to be my bank.",
  consent: true,
  website: "",
};

describe("consultation request rules", () => {
  it("accepts a complete request", () => {
    expect(consultationSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts an impersonation scam request", () => {
    expect(consultationSchema.safeParse({ ...valid, scamType: "Impersonation scam" }).success).toBe(true);
  });

  it("refuses a request without consent", () => {
    expect(consultationSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it("refuses a message that contains a card number", () => {
    const withCard = { ...valid, message: "My card is 4111 1111 1111 1111 and they took money." };
    expect(consultationSchema.safeParse(withCard).success).toBe(false);
  });

  it("allows short numbers such as amounts and dates", () => {
    const withAmounts = { ...valid, message: "I lost 2,500 on 12/03/2026, reference 884213." };
    expect(consultationSchema.safeParse(withAmounts).success).toBe(true);
  });
});
