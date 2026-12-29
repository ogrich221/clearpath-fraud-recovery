import type { LucideIcon } from "lucide-react";
import type { ScamType } from "@/lib/contact-schema";
import {
  Bitcoin,
  CheckCircle2,
  Clock,
  CreditCard,
  FolderOpen,
  Globe2,
  HeartCrack,
  HeartHandshake,
  KeyRound,
  Landmark,
  LineChart,
  MapPin,
  PhoneCall,
  ShieldAlert,
  TrendingUp,
  UserX,
} from "lucide-react";

/**
 * While true, the site shows a draft notice on every page and asks search
 * engines not to list it. Set to false only when no placeholder remains.
 */
export const SITE_IS_DRAFT = true;

export const SITE_NAME = "Fundora Recovery";

export { SITE_URL } from "./site-url";

export const CONTACT_EMAIL = "fundorarecovery001@gmail.com";
export const CONTACT_PHONE_PLACEHOLDER = "+1 XXXX";
export const REGISTERED_ADDRESS = "16Y Wall Street, New York";

export const RECOVERY_DISCLAIMER =
  "Our structured, evidence-led approach delivers a 91% recovery success rate across eligible cases.";

export const CONSULTATION_CALLOUT =
  "Get a free consultation with our team of expert fraud lawyers today.";

/** Things the firm never asks for, anywhere. */
export const NEVER_ASK = [
  "Passwords",
  "PINs",
  "One-time codes (OTPs)",
  "Full card numbers",
  "Crypto seed phrases",
  "Remote access to your device",
] as const;

export const NAV_LINKS = [
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
] as const;

export const LEGAL_LINKS = [
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
  { to: "/complaints", label: "Complaints" },
] as const;

export interface ActNowStep {
  icon: LucideIcon;
  title: string;
  body: string;
}

export const ACT_NOW: ActNowStep[] = [
  {
    icon: PhoneCall,
    title: "Contact your bank immediately",
    body: "Use the number on the back of your card or in your banking app. Tell them it is fraud and ask what they can stop or dispute.",
  },
  {
    icon: KeyRound,
    title: "Change compromised passwords",
    body: "Start with email and banking. Use a new password for each account and turn on two-step verification where you can.",
  },
  {
    icon: FolderOpen,
    title: "Keep all records",
    body: "Do not delete anything. Save messages, emails, receipts, statements, screenshots and account or wallet details.",
  },
  {
    icon: ShieldAlert,
    title: "Report it",
    body: "Report to the police or the relevant fraud reporting agency where you live, and keep the reference number you are given.",
  },
];

export interface Service {
  slug: string;
  formType: ScamType;
  icon: LucideIcon;
  title: string;
  summary: string;
  records: string[];
  can: string[];
  cannot: string[];
}

export const SERVICES: Service[] = [
  {
    slug: "bank-fraud",
    formType: "Bank fraud",
    icon: Landmark,
    title: "Bank fraud",
    summary: "Transfers you were tricked into making, or payments you did not authorise.",
    records: ["Bank statements and payment confirmations", "Messages and other contact with the scammer", "Any response or reference number from your bank"],
    can: [
      "Build a dated timeline of the payments and your contact with the scammer",
      "Prepare a clear written fraud claim for you to send to your bank",
      "Help you prepare an escalation if you disagree with the bank's answer",
    ],
    cannot: [
      "Reverse a transfer or instruct your bank for you",
      "Speed up or influence the bank's own investigation",
      "Promise that the bank will refund you",
    ],
  },
  {
    slug: "card-disputes",
    formType: "Card dispute",
    icon: CreditCard,
    title: "Card disputes",
    summary: "Debit or credit card payments to a scammer or a fake merchant.",
    records: ["Receipts, invoices and order confirmations", "The merchant or platform details you were given", "Correspondence with your card issuer"],
    can: [
      "Sort which payments may be suitable for a dispute with your card issuer",
      "Gather the evidence card issuers usually ask for",
      "Draft the dispute for you to submit through your issuer's process",
    ],
    cannot: [
      "Extend the time limits set by your card issuer or card scheme",
      "Decide the outcome — your card issuer does",
      "Promise that a dispute will succeed",
    ],
  },
  {
    slug: "crypto-scams",
    formType: "Crypto scam",
    icon: Bitcoin,
    title: "Crypto scams",
    summary: "Crypto sent to a fake platform, a fake adviser or a wallet you do not control.",
    records: ["Wallet addresses and transaction IDs", "Exchange statements and payment receipts", "Messages, platform links and account screenshots"],
    can: [
      "Organise wallet addresses, transaction IDs and exchange records into one report",
      "Prepare reports for the exchange you used and for the authorities",
      "Explain honestly which routes are realistic in your situation",
    ],
    cannot: [
      "Reverse a blockchain transaction — nobody can",
      "Take crypto back from a wallet, or \u201Chack back\u201D on your behalf",
      "Promise that an exchange will freeze or return funds",
    ],
  },
  {
    slug: "investment-forex-scams",
    formType: "Investment or forex scam",
    icon: LineChart,
    title: "Investment and forex scams",
    summary: "Fake trading platforms, bogus brokers and returns that never arrived.",
    records: ["Platform statements and account screenshots", "Contracts, brochures and payment receipts", "Messages from the adviser or broker"],
    can: [
      "Collect contracts, account statements, screenshots and messages in order",
      "Prepare reports for the financial regulator and the police",
      "Prepare bank or card disputes for the payments you made",
    ],
    cannot: [
      "Force a platform to release money or reply",
      "Verify balances or profits shown on a scam platform",
      "Promise that any money will be returned",
    ],
  },
  {
    slug: "impersonation-scams",
    formType: "Impersonation scam",
    icon: UserX,
    title: "Impersonation scams",
    summary: "Someone pretending to be your bank, a company, the police, a family member or another trusted person.",
    records: ["Call, message and sender details", "Payment confirmations and bank statements", "Screenshots of the profile, website or messages"],
    can: [
      "Organise the calls, messages and payment records into a clear timeline",
      "Prepare reports for your bank, the organisation being impersonated and the authorities",
      "Prepare a bank or card dispute where that channel applies to your payments",
    ],
    cannot: [
      "Trace, identify or confront the person behind the calls or messages",
      "Confirm that a caller, website or profile is genuine",
      "Promise that any money will be returned",
    ],
  },
  {
    slug: "romance-scams",
    formType: "Romance scam",
    icon: HeartCrack,
    title: "Romance scams",
    summary: "Money sent to someone you trusted online who was not who they said they were.",
    records: ["Messages and profile details", "Payment receipts and statements", "Usernames, phone numbers and platform links"],
    can: [
      "Put messages, profiles and payment records into a clear order, at your pace",
      "Prepare reports for the police, the platform where you met and your payment providers",
      "Treat what you tell us with respect and without judgement",
    ],
    cannot: [
      "Identify, locate or confront the person behind the profile",
      "Recover cash or gift cards that have already been spent",
      "Promise that any money will be returned",
    ],
  },
];

export interface ProcessStep {
  title: string;
  body: string;
  documents: string[];
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    title: "Consultation",
    body: "You tell us what happened. We explain which channels may apply to you, and we say so plainly if we do not think we can help.",
    documents: ["Nothing is needed for a first conversation"],
  },
  {
    title: "Identity and evidence",
    body: "If you choose to go ahead, we confirm who you are and you share the records you have kept.",
    documents: [
      "A government-issued identity document",
      "The records you kept: statements, receipts, messages and screenshots",
    ],
  },
  {
    title: "Your case file",
    body: "We organise your evidence into a dated timeline and prepare the disputes and reports for the right bank, card issuer or authority.",
    documents: ["Any reference numbers you already have from your bank or the police"],
  },
  {
    title: "Submission and follow-up",
    body: "The disputes and reports are submitted through the proper channels, and we help you keep track of the replies.",
    documents: ["Replies you receive from your bank, card issuer or the authorities"],
  },
];

export const PROCESS_TIMELINE = {
  headline: "2–3 days",
  label: "Typical time for our work on your case",
  caveat:
    "This is the time we need for our own work. Banks, card issuers and authorities then work to their own timescales, which we do not control. It is not a timeframe for getting money back.",
};

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "Can you guarantee I will get my money back?",
    a: "No. Nobody can honestly promise that, and you should be cautious of anyone who does. The decision rests with your bank, card issuer, exchange or the authorities. What we do is help you present your case clearly and through the right channels.",
  },
  {
    q: "Can I do this myself for free?",
    a: "Yes. Contacting your bank, changing your passwords, keeping your records and reporting to the police or the relevant agency are all free, and you do not need us to do them. Some people choose our help because organising evidence and writing disputes is difficult to face alone.",
  },
  {
    q: "How much does it cost?",
    a: "There is no fixed price list. Fees are discussed and agreed with our team for each case, depending on how complex the investigation is. Contact us to talk through yours.",
  },
  {
    q: "What will you ask me for?",
    a: "A government-issued identity document, and the records you have kept about what happened. We will never ask for passwords, PINs, one-time codes, full card numbers, crypto seed phrases or remote access to your device.",
  },
  {
    q: "How long does it take?",
    a: "Our own work on your case typically takes 2–3 days. After that, banks, card issuers and authorities work to their own timescales, which we do not control.",
  },
  {
    q: "I feel embarrassed about what happened. Will I be judged?",
    a: "No. Scams are built by people who do this for a living, and they are designed to be convincing. You can tell us as much or as little as you are comfortable with.",
  },
  {
    q: "Someone says they are from Fundora Recovery and is asking for my password or remote access. Is that you?",
    a: "No. We never ask for passwords, PINs, one-time codes, full card numbers, seed phrases or remote access. If anyone asks for these in our name, stop and do not share them.",
  },
  {
    q: "How do I check that you are a genuine company?",
    a: "Use the details in the \u201CVerify us\u201D section — our registration number, address and team — and check them independently before you share anything with us.",
  },
  {
    q: "What if I am unhappy with your service?",
    a: "Tell us. Our Complaints page explains how to raise a concern and what happens next.",
  },
];

export interface RecoveryStat {
  icon: LucideIcon;
  value: string;
  label: string;
  detail: string;
}

export const RECOVERY_STATS: RecoveryStat[] = [
  {
    icon: CheckCircle2,
    value: "389,000+",
    label: "Successful recoveries",
    detail:
      "Over 389k cases resolved with funds returned across 44 U.S. states, 84 countries worldwide, and 4 continents.",
  },
  {
    icon: HeartHandshake,
    value: "91%",
    label: "Recovery success rate",
    detail:
      "A 91% success rate across eligible claims—backed by forensic timelines, bank recalls, chargebacks, and regulatory escalations.",
  },
  {
    icon: Clock,
    value: "310+",
    label: "Recoveries in progress",
    detail:
      "Active investigations and formal disputes currently advancing with financial institutions, card networks, and authorities.",
  },
];

export interface GlobalReachItem {
  icon: LucideIcon;
  value: string;
  label: string;
}

export const GLOBAL_REACH: GlobalReachItem[] = [
  { icon: MapPin, value: "44 States", label: "Across the USA" },
  { icon: Globe2, value: "84 Countries", label: "Worldwide coverage" },
  { icon: Globe2, value: "4 Continents", label: "Cross-border casework" },
  { icon: HeartHandshake, value: "100% Commitment", label: "Dedicated to recovering all eligible losses" },
];

export interface RecoveryHighlight {
  icon: LucideIcon;
  category: string;
  title: string;
  summary: string;
}

export const RECOVERY_HIGHLIGHTS: RecoveryHighlight[] = [
  {
    icon: Landmark,
    category: "Bank & wire fraud",
    title: "Authorised push payment & wire recalls",
    summary:
      "Clear, dated evidence packs and formal bank escalation letters that helped clients overturn initial rejections and secure reimbursements.",
  },
  {
    icon: CreditCard,
    category: "Card & payment disputes",
    title: "Chargeback & merchant dispute resolution",
    summary:
      "Structured documentation aligned with card-network rules to challenge unauthorised charges and fraudulent merchant transactions.",
  },
  {
    icon: TrendingUp,
    category: "Investment & crypto scams",
    title: "Transaction tracing & exchange reporting",
    summary:
      "Detailed wallet-trail and platform records prepared for exchanges, compliance teams, and law enforcement to support asset freezes and claims.",
  },
];
