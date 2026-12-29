import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/lib/countries";
import { startClaimSchema } from "@/lib/claim-schema";

describe("country selection", () => {
  it("offers all 249 ISO country and territory options without duplicate codes", () => {
    expect(COUNTRIES).toHaveLength(249);
    expect(new Set(COUNTRIES.map((country) => country.code)).size).toBe(249);
    expect(COUNTRIES.find((country) => country.code === "US")?.name).toBe("United States");
    expect(COUNTRIES.find((country) => country.code === "GB")?.name).toBe("United Kingdom");
  });

  it("keeps every selected country compatible with the account details form", () => {
    for (const country of COUNTRIES) {
      const result = startClaimSchema.safeParse({
        firstName: "Test",
        lastName: "Person",
        country: country.name,
        email: "test@example.com",
        phone: "+1 555 0100",
        password: "a-new-password",
        profilePin: "482910",
        consent: true,
      });
      expect(result.success, country.name).toBe(true);
      if (result.success) expect(result.data.country).toBe(country.name);
    }
  });
});
