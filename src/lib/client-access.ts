export interface EmailConfirmationUser {
  email_confirmed_at?: string | null;
}

export interface ClientAccessStatus {
  approved?: boolean | null;
  suspended?: boolean | null;
}

/** Client and administrator accounts must confirm their email before opening protected pages. */
export function hasConfirmedEmail(user: EmailConfirmationUser | null | undefined): boolean {
  return typeof user?.email_confirmed_at === "string" && user.email_confirmed_at.length > 0;
}

/** Clients must have a confirmed email, an active (unsuspended) account, and admin approval. */
export function canAccessClientPortal(
  user: EmailConfirmationUser | null | undefined,
  access: ClientAccessStatus | null | undefined,
): boolean {
  return hasConfirmedEmail(user) && access?.approved === true && access?.suspended !== true;
}
