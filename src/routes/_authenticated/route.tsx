import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { type AdminGate } from "@/lib/admin-access";
import { canAccessClientPortal, hasConfirmedEmail, type ClientAccessStatus } from "@/lib/client-access";

// The session lives in the browser, so this gate runs there. The database checks every
// request again, so nothing here is the only protection.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    if (!hasConfirmedEmail(data.user)) {
      throw redirect({ to: "/auth", search: { confirm: true } });
    }
    const { data: gateData } = await supabase.rpc("admin_gate");
    const gate = gateData as unknown as AdminGate | null;
    if (!gate?.has_role) {
      const { data: accessData, error: accessError } = await supabase.rpc("client_access_status");
      const rpcAccess = !accessError && accessData ? (accessData as unknown as ClientAccessStatus) : null;
      const appApproved = data.user.app_metadata?.["approved"] === true;
      const effectiveAccess: ClientAccessStatus = {
        approved: rpcAccess?.approved === true || appApproved,
        suspended: rpcAccess?.suspended === true,
      };
      if (!canAccessClientPortal(data.user, effectiveAccess)) {
        if (effectiveAccess.suspended) {
          throw redirect({ to: "/auth", search: { suspended: true } });
        }
        throw redirect({ to: "/auth", search: { pending: true } });
      }
    }
    return { userId: data.user.id, email: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
