import { describe, expect, it } from "vitest";

import { SERVICES } from "@/content/site";
import { SCAM_TYPES } from "@/lib/contact-schema";

describe("scam consultation options", () => {
  it("gives every service a valid consultation type", () => {
    for (const service of SERVICES) {
      expect(SCAM_TYPES).toContain(service.formType);
    }
  });

  it("includes impersonation scams", () => {
    expect(SERVICES.some((service) => service.slug === "impersonation-scams")).toBe(true);
    expect(SCAM_TYPES).toContain("Impersonation scam");
  });
});
