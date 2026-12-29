import { Link, Outlet, createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";

import { PinGate } from "@/components/portal/PinGate";
import { PortalShell } from "@/components/portal/PortalShell";
import { LogoLoader } from "@/components/site/LogoLoader";
import { Button } from "@/components/ui/button";
import { PortalProvider } from "@/hooks/use-portal";
import { portalQuery } from "@/lib/portal-data";

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({
    meta: [
      { title: "Client area | Fundora Recovery" },
      { name: "description", content: "Your secure Fundora Recovery client area." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(portalQuery(context.userId, context.email)),
  pendingMs: 150,
  pendingComponent: PortalPending,
  errorComponent: PortalLoadError,
  notFoundComponent: PortalNotFound,
  component: PortalLayout,
});

function PortalLayout() {
  const { userId, email } = Route.useRouteContext();
  return (
    <PortalProvider userId={userId} email={email}>
      <PinGate userId={userId}>
        <PortalShell>
          <Outlet />
        </PortalShell>
      </PinGate>
    </PortalProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist">
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">{children}</div>
    </div>
  );
}

function PortalPending() {
  return (
    <LogoLoader fullScreen label="Loading your records…" />
  );
}

function PortalLoadError({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <Frame>
      <div role="alert" className="rounded-2xl border bg-card p-8 text-center shadow-soft">
        <CircleAlert aria-hidden="true" className="mx-auto size-9 text-destructive" />
        <h1 className="mt-4 text-2xl font-semibold">We could not load your records</h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Nothing has been lost. Please check your connection and try again.
        </p>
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
            <Link to="/">Back to the website</Link>
          </Button>
        </div>
      </div>
    </Frame>
  );
}

function PortalNotFound() {
  return (
    <Frame>
      <div className="rounded-2xl border bg-card p-8 text-center shadow-soft">
        <h1 className="text-2xl font-semibold">That page is not in your client area</h1>
        <Button asChild variant="cta" size="xl" className="mt-6">
          <Link to="/portal">Go to Overview</Link>
        </Button>
      </div>
    </Frame>
  );
}
