import { QrCode } from "lucide-react";

import { SITE_URL } from "@/content/site";

import { Section } from "./Section";

/**
 * The scan code at the foot of the home page. It encodes SITE_URL, so the
 * picture and the written address always say the same thing.
 */
export function ScanCode() {
  const address = SITE_URL.replace(/^https?:\/\//, "");

  return (
    <Section tone="mist" className="border-t border-border">
      <div className="flex flex-col items-center gap-10 md:flex-row md:gap-14">
        <a
          href={SITE_URL}
          className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border transition-transform duration-200 hover:-translate-y-0.5"
        >
          <img
            src="/qr-code.svg"
            alt={`Scan this code to open ${address}`}
            width={176}
            height={176}
            className="block size-40 sm:size-44"
          />
        </a>

        <div className="max-w-xl text-center md:text-left">
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-teal-deep">
            <QrCode aria-hidden="true" className="size-4" />
            Scan to continue
          </p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Take this page with you</h2>
          <p className="mt-4 text-muted-foreground">
            Point your phone's camera at the code to open {address} on your device. It is a handy way to keep
            our details close while you gather your records.
          </p>
          <a
            href={SITE_URL}
            className="mt-5 inline-block font-semibold text-teal-deep underline-offset-4 hover:underline"
          >
            {address}
          </a>
        </div>
      </div>
    </Section>
  );
}
