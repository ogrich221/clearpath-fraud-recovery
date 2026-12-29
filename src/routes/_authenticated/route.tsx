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
      const { data: accessData } = await supabase.rpc("client_access_status");
      const access = accessData as unknown as ClientAccessStatus | null;
      if (!canAccessClientPortal(data.user, access)) {
        if (access?.suspended) {
          throw redirect({ to: "/auth", search: { suspended: true } });
        }
        throw redirect({ to: "/auth", search: { pending: true } });
      }
    }
    return { userId: data.user.id, email: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
