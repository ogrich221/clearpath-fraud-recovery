import { z } from "zod";

export const SCAM_TYPES = [
  "Bank fraud",
  "Card dispute",
  "Crypto scam",
  "Investment or forex scam",
  "Romance scam",
  "Impersonation scam",
  "Something else / not sure",
] as const;

export type ScamType = (typeof SCAM_TYPES)[number];

/** 13–19 digits in a row, allowing spaces or dashes between them: looks like a card number. */
export const CARD_NUMBER_PATTERN = /(?:\d[ -]?){13,19}/;

export const SENSITIVE_DETAILS_MESSAGE =
  "This looks like it contains a card number. Please remove it — we never need card numbers, passwords, PINs, codes or seed phrases.";

export const consultationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Please enter your name." })
    .max(100, { message: "Name must be 100 characters or fewer." }),
  email: z
    .string()
    .trim()
    .min(1, { message: "Please enter your email address." })
    .max(255, { message: "Email must be 255 characters or fewer." })
    .email({ message: "Please enter a valid email address." }),
  scamType: z.enum(SCAM_TYPES, { message: "Please choose the option that fits best." }),
  message: z
    .string()
    .trim()
    .min(1, { message: "Please tell us briefly what happened." })
    .max(1500, { message: "Please keep this to 1,500 characters or fewer." })
    .refine((value) => !CARD_NUMBER_PATTERN.test(value), { message: SENSITIVE_DETAILS_MESSAGE }),
  consent: z.boolean().refine((value) => value === true, {
    message: "Please tick the box so we can contact you about this request.",
  }),
  /** Hidden field that people leave empty. */
  website: z.string().max(200).default(""),
});

export type ConsultationInput = z.input<typeof consultationSchema>;
