export interface EmailConfirmationUser {
  email_confirmed_at?: string | null;
}

/** Client and administrator accounts must confirm their email before opening protected pages. */
export function hasConfirmedEmail(user: EmailConfirmationUser | null | undefined): boolean {
  return typeof user?.email_confirmed_at === "string" && user.email_confirmed_at.length > 0;
}
