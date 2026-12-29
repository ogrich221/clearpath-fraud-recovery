import { Link } from "@tanstack/react-router";
import { QrCode, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

import {
  CONTACT_EMAIL,
  CONTACT_PHONE_PLACEHOLDER,
  LEGAL_LINKS,
  NAV_LINKS,
  NEVER_ASK,
  RECOVERY_DISCLAIMER,
  REGISTERED_ADDRESS,
} from "@/content/site";

import { Missing } from "./Missing";
import { Wordmark } from "./Wordmark";

const footerLink =
  "text-on-navy-muted underline-offset-4 transition-colors duration-200 hover:text-on-navy hover:underline";

// Crisp 21x21 QR-style matrix with standard 7x7 finder patterns in 3 corners.
const QR_MATRIX = [
  "111111101011011111111",
  "100000100100101000001",
  "101110101110001011101",
  "101110101001101011101",
  "101110100110101011101",
  "100000101010001000001",
  "111111101010101111111",
  "000000001101000000000",
  "101101110010110101101",
  "010010001101001010010",
  "110111101011101101011",
  "001000010100010010100",
  "101110111010111011001",
  "000000001011001001110",
  "111111101100101110101",
  "100000100010100010010",
  "101110101101111011101",
  "101110101010001000100",
  "101110100111011101011",
  "100000101000100010100",
  "111111101110110111011",
];

function AppQrCodeSvg() {
  return (
    <svg
      viewBox="0 0 21 21"
      className="size-36 rounded-lg bg-white p-2.5 text-navy shadow-soft"
      role="img"
      aria-label="QR code to open Fundora Recovery on iOS and Android"
    >
      {QR_MATRIX.map((row, y) =>
        row.split("").map((cell, x) =>
          cell === "1" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null,
        ),
      )}
    </svg>
  );
}

export function SiteFooter() {
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setQrOpen(true);
    window.addEventListener("fundora:open-app-qr", handleOpen);
    return () => window.removeEventListener("fundora:open-app-qr", handleOpen);
  }, []);

  return (
    <footer className="surface-navy">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr_1.1fr]">
        <div className="space-y-5">
          <Wordmark onNavy />
          <p className="max-w-sm text-on-navy-muted">
            We help fraud victims organise evidence, dispute transactions and report to the appropriate
            authorities. {RECOVERY_DISCLAIMER}
          </p>
          <div className="space-y-2">
            <Missing label="Registration number" />
            <br />
            <span className="text-on-navy-muted">{REGISTERED_ADDRESS}</span>
            <br />
            <a href={`mailto:${CONTACT_EMAIL}`} className={`${footerLink} break-all`}>
              {CONTACT_EMAIL}
            </a>
            <br />
            <Missing label={`Contact phone number (${CONTACT_PHONE_PLACEHOLDER})`} />
          </div>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-widest text-teal">Pages</h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/" className={footerLink}>
                Home
              </Link>
            </li>
            {[...NAV_LINKS, ...LEGAL_LINKS].map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={footerLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-widest text-teal">
            We will never ask for
          </h2>
          <ul className="mt-4 space-y-2.5 text-on-navy-muted">
            {NEVER_ASK.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div id="footer-app-qr" className="scroll-mt-8">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-widest text-teal">
            Mobile App
          </h2>
          <p className="mt-4 text-sm text-on-navy-muted">
            Available for iOS &amp; Android. Scan the code with your phone camera to access your
            recovery portal on mobile.
          </p>

          {qrOpen ? (
            <div
              role="region"
              aria-label="Mobile app QR scan code"
              className="mt-4 rounded-2xl border border-teal/50 bg-navy-soft/90 p-4 shadow-soft"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal">
                  <Smartphone aria-hidden="true" className="size-3.5" />
                  Scan for iOS &amp; Android
                </span>
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  aria-label="Close QR scan code"
                  className="rounded-md p-1 text-on-navy-muted hover:bg-on-navy/10 hover:text-on-navy"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="mt-3 flex justify-center">
                <AppQrCodeSvg />
              </div>
              <p className="mt-3 text-center text-xs text-on-navy-muted">
                Point your iPhone or Android camera at the QR code to open Fundora Recovery Mobile.
              </p>
              <div className="mt-3 flex justify-center gap-2 text-xs font-semibold text-on-navy">
                <span className="rounded-md border border-navy-line bg-on-navy/5 px-2.5 py-1">
                  iOS App Store
                </span>
                <span className="rounded-md border border-navy-line bg-on-navy/5 px-2.5 py-1">
                  Google Play
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-teal/50 bg-on-navy/10 px-4 py-2.5 text-sm font-semibold text-on-navy transition-colors hover:bg-teal hover:text-navy"
            >
              <QrCode aria-hidden="true" className="size-4" />
              Open scan code
            </button>
          )}
        </div>
      </div>
      <div className="border-t border-navy-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-sm text-on-navy-muted sm:px-8">
          © {new Date().getFullYear()} Fundora Recovery. Contacting your bank and reporting fraud to the
          authorities is free to do yourself.
        </p>
      </div>
    </footer>
  );
}
