import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/content/site";

import { QR_TARGET, buildQrSvg } from "../../scripts/generate-qr.ts";

describe("home page scan code", () => {
  it("points at the site address", async () => {
    expect(SITE_URL).toMatch(/^https:\/\/[^\s]+$/);

    const [file, expected] = await Promise.all([
      Promise.resolve(readFileSync(QR_TARGET, "utf8")),
      buildQrSvg(),
    ]);

    expect(file).toBe(expected);
  });
});
