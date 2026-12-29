import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Administrator only. The database decides: the caller must hold the admin role and have
 * a confirmed email address. Two-factor authentication is not required for admin access.
 */
export const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase.rpc("is_admin");
    if (error || data !== true) throw new Error("Forbidden: administrator access required");
    return next();
  });
