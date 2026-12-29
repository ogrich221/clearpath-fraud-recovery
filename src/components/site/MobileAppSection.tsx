import { BellRing, CheckCircle2, Lock, QrCode, ShieldCheck, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Section, SectionHeading } from "./Section";

const APP_FEATURES = [
  {
    icon: BellRing,
    title: "Live case & fee updates",
    body: "Follow every stage of your recovery, officer messages, and service fee updates in real time.",
  },
  {
    icon: ShieldCheck,
    title: "Encrypted evidence capture",
    body: "Scan bank statements, receipts, and screenshots directly from your phone into your case file.",
  },
  {
    icon: Lock,
    title: "6-digit PIN & biometric lock",
    body: "Every session is protected by your personal 6-digit Profile PIN and device security.",
  },
] as const;

export function openFooterAppQr() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("fundora:open-app-qr"));
  const target = document.getElementById("footer-app-qr");
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

export function MobileAppSection() {
  return (
    <Section id="mobile-app" tone="white">
      <div className="grid gap-10 rounded-3xl border bg-mist/60 p-6 shadow-soft sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12">
        <div>
          <SectionHeading
            eyebrow="Mobile app · iOS & Android"
            title="Track your recovery on iOS and Android"
            intro="Stay connected with your case officer wherever you are. Review progress, upload evidence securely, and check messages from your iPhone or Android device."
          />

          <ul className="mt-8 space-y-4">
            {APP_FEATURES.map((feature) => (
              <li key={feature.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3.5">
                <span className="grid size-10 shrink-0 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                  <feature.icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">{feature.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button type="button" variant="cta" size="xl" onClick={openFooterAppQr}>
              <QrCode aria-hidden="true" className="size-5" />
              Get the app (iOS &amp; Android)
            </Button>
            <button
              type="button"
              onClick={openFooterAppQr}
              className="inline-flex h-12 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold text-foreground shadow-xs transition-colors hover:border-teal-deep"
            >
              <Smartphone aria-hidden="true" className="size-4 text-teal-deep" />
              App Store · Google Play
            </button>
          </div>
        </div>

        {/* Clickable preview card */}
        <button
          type="button"
          onClick={openFooterAppQr}
          className="surface-navy hero-backdrop group flex flex-col justify-between rounded-2xl p-6 text-left shadow-soft transition-transform duration-200 hover:-translate-y-0.5 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-teal/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal">
              <Smartphone aria-hidden="true" className="size-3.5" />
              iOS &amp; Android Ready
            </span>
            <QrCode
              aria-hidden="true"
              className="size-7 text-teal transition-transform duration-200 group-hover:scale-105"
            />
          </div>

          <div className="mt-8 space-y-3">
            <p className="font-display text-2xl font-semibold text-on-navy">
              Fundora Recovery Mobile
            </p>
            <p className="text-sm leading-relaxed text-on-navy-muted">
              Click to open the QR scan code in the footer and install on your iPhone, iPad, or
              Android device.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-navy-line pt-5 text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-on-navy">
              <CheckCircle2 aria-hidden="true" className="size-4 text-teal" />
              iOS 15+ &amp; Android 10+
            </span>
            <span className="font-semibold text-teal underline-offset-4 group-hover:underline">
              Show QR scan code →
            </span>
          </div>
        </button>
      </div>
    </Section>
  );
}
