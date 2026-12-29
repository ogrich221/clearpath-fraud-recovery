import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Administrator only. The database decides: the caller must hold the admin role, have passed
 * two-factor in this session, and have done so within the last 12 hours.
 */
export const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase.rpc("is_admin");
    if (error || data !== true) throw new Error("Forbidden: administrator access required");
    return next();
  });

/** Holds the admin role but may not have passed two-factor yet. Only for two-factor recovery. */
export const requireAdminRole = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || data !== true) throw new Error("Forbidden: administrator access required");
    return next();
  });
