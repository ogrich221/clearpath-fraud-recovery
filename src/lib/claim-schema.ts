import { z } from "zod";

import { CARD_NUMBER_PATTERN, SCAM_TYPES, SENSITIVE_DETAILS_MESSAGE } from "./contact-schema";

/** The six stages a case moves through, in order. Only the team moves a case forward. */
export const CASE_STATUSES = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "evidence_needed", label: "Evidence Needed" },
  { value: "filed", label: "Dispute or Report Filed" },
  { value: "awaiting_response", label: "Awaiting Response" },
  { value: "closed", label: "Closed" },
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number]["value"];

export function statusLabel(status: string): string {
  return CASE_STATUSES.find((item) => item.value === status)?.label ?? "Submitted";
}

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD"] as const;

const noCardNumber = (value: string) => !CARD_NUMBER_PATTERN.test(value);

export const personalDetailsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, { message: "Please enter your full name." })
    .max(100, { message: "Name must be 100 characters or fewer." }),
  country: z
    .string()
    .trim()
    .min(1, { message: "Please enter the country you live in." })
    .max(60, { message: "Country must be 60 characters or fewer." }),
  phone: z
    .string()
    .trim()
    .min(6, { message: "Please enter a phone number we can reach you on." })
    .max(30, { message: "Phone number must be 30 characters or fewer." })
    .regex(/^[+\d][\d\s().-]*$/, { message: "Use digits, spaces and + only." }),
});

export const profilePinSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { message: "Please enter a 6-digit numeric PIN." });

export const startClaimSchema = personalDetailsSchema.omit({ fullName: true }).extend({
  firstName: z
    .string()
    .trim()
    .min(1, { message: "Please enter your first name." })
    .max(50, { message: "First name must be 50 characters or fewer." }),
  lastName: z
    .string()
    .trim()
    .min(1, { message: "Please enter your last name." })
    .max(50, { message: "Last name must be 50 characters or fewer." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Please enter your email address." })
    .max(255, { message: "Email must be 255 characters or fewer." })
    .email({ message: "Please enter a valid email address." }),
  password: z
    .string()
    .min(8, { message: "Use at least 8 characters." })
    .max(72, { message: "Use 72 characters or fewer." }),
  profilePin: profilePinSchema,
  consent: z.boolean().refine((value) => value === true, {
    message: "Please tick the box so we can open your secure account.",
  }),
});

export const claimDetailsSchema = z.object({
  scamType: z.enum(SCAM_TYPES, { message: "Please choose the option that fits best." }),
  incidentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Please choose roughly when it happened." })
    .refine((value) => value <= new Date().toISOString().slice(0, 10), {
      message: "The date cannot be in the future.",
    }),
  amountLost: z
    .number({ message: "Please enter an approximate amount, in numbers only." })
    .min(0, { message: "The amount cannot be negative." })
    .max(999_999_999_999, { message: "Please check the amount." }),
  currency: z.enum(CURRENCIES, { message: "Please choose a currency." }),
  summary: z
    .string()
    .trim()
    .min(1, { message: "Please tell us briefly what happened." })
    .max(2000, { message: "Please keep this to 2,000 characters or fewer." })
    .refine(noCardNumber, { message: SENSITIVE_DETAILS_MESSAGE }),
});

export type ClaimDetailsInput = z.infer<typeof claimDetailsSchema>;

export const messageSchema = z.object({
  caseId: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(1, { message: "Please write a message first." })
    .max(2000, { message: "Please keep this to 2,000 characters or fewer." })
    .refine(noCardNumber, { message: SENSITIVE_DETAILS_MESSAGE }),
});

export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"];

/** Returns a plain-language reason a file cannot be uploaded, or null when it can. */
export function documentProblem(file: { size: number; type: string }): string | null {
  if (!DOCUMENT_TYPES.includes(file.type)) return "Only PDF, PNG, JPG, WEBP and plain text files can be uploaded.";
  if (file.size > DOCUMENT_MAX_BYTES) return "Files must be 10 MB or smaller.";
  return null;
}
