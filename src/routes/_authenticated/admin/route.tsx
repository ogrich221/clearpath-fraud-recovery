import { Link, Outlet, createFileRoute, redirect, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { LogoLoader } from "@/components/site/LogoLoader";
import { Button } from "@/components/ui/button";
import { AdminProvider } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";
import { canAccessAdmin, type AdminGate } from "@/lib/admin-access";

// Decides which screen to show. Every admin read and change is checked again on the server.
export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin | Fundora Recovery" },
      { name: "description", content: "Fundora Recovery administration." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.rpc("admin_gate");
    if (error) throw new Error("Administrator access could not be checked.");
    const gate = data as unknown as AdminGate | null;
    if (!gate) throw new Error("Administrator access could not be checked.");
    if (!gate.has_role) throw redirect({ to: "/portal" });
    if (!canAccessAdmin(gate)) {
      await supabase.auth.signOut();
      throw redirect({ to: "/auth" });
    }
  },
  pendingMs: 0,
  pendingComponent: () => <LogoLoader fullScreen label="Opening the admin dashboard…" />,
  errorComponent: AdminError,
  notFoundComponent: AdminNotFound,
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <AdminProvider>
      <AdminShell>
        <Outlet />
      </AdminShell>
    </AdminProvider>
  );
}

function AdminError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div role="alert" className="grid min-h-screen place-content-center bg-mist px-6 text-center">
      <h1 className="text-2xl font-semibold">The admin dashboard could not be opened</h1>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">Nothing has been changed. Please try again.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          variant="cta"
          size="xl"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
        <Button asChild variant="outline" size="xl">
          <Link to="/auth">Sign in again</Link>
        </Button>
      </div>
    </div>
  );
}

function AdminNotFound() {
  return (
    <div className="grid min-h-screen place-content-center bg-mist px-6 text-center">
      <h1 className="text-2xl font-semibold">That page is not in the admin dashboard</h1>
      <Button asChild variant="cta" size="xl" className="mt-6 justify-self-center">
        <Link to="/admin">Go to Overview</Link>
      </Button>
    </div>
  );
}
