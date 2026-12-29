import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import QRCode from "qrcode";

import { SITE_URL } from "../src/content/site-url.ts";

/** Where the generated scan code is served from on the site. */
export const QR_TARGET = resolve(import.meta.dirname, "../public/qr-code.svg");

/**
 * Builds the scan code that opens the site. Navy modules on white, with a quiet
 * zone so phone cameras can read it from a screen or a printout.
 */
export function buildQrSvg() {
  return QRCode.toString(SITE_URL, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 512,
    color: { dark: "#0B1F3A", light: "#FFFFFF" },
  });
}

if (import.meta.main) {
  const svg = await buildQrSvg();
  mkdirSync(resolve(QR_TARGET, ".."), { recursive: true });
  writeFileSync(QR_TARGET, svg);
  console.log(`wrote ${QR_TARGET} for ${SITE_URL}`);
}
