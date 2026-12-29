import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { hasConfirmedEmail } from "@/lib/client-access";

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
    return { userId: data.user.id, email: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
