export interface AdminGate {
  has_role: boolean;
  email_confirmed: boolean;
  verified: boolean;
}

/** The server also enforces this: the admin role plus a confirmed email address. */
export function canAccessAdmin(gate: AdminGate | null): boolean {
  return gate !== null && gate.has_role && gate.email_confirmed && gate.verified;
}
