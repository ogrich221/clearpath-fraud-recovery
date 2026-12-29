import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { needsSecondFactor } from "@/lib/session";

// The session lives in the browser, so this gate runs there. The database checks every
// request again, so nothing here is the only protection.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    // Administrators use a confirmed email instead; client two-factor remains unchanged.
    if (isAdmin !== true && (await needsSecondFactor())) throw redirect({ to: "/auth" });
    return { userId: data.user.id, email: data.user.email ?? "" };
  },
  component: () => <Outlet />,
});
