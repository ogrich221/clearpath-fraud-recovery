import { Link } from "@tanstack/react-router";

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

export function SiteFooter() {
  return (
    <footer className="surface-navy">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">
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
