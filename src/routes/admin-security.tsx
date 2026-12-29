import { Link, createFileRoute } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin-security")({
  head: () => ({
    meta: [
      ...pageHead("Administrator access", "Sign in with the confirmed Fundora Recovery administrator email.").meta,
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminSecurity,
});

function AdminSecurity() {
  return (
    <div className="page-enter bg-mist">
      <div className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <div className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <MailCheck aria-hidden="true" className="size-10 text-teal-deep" />
          <h1 className="mt-4 text-2xl font-semibold">Administrator access</h1>
          <p className="mt-3 text-muted-foreground">
            Use the single administrator account with its confirmed email address. Two-factor authentication is no
            longer required for the admin dashboard.
          </p>
          <Button asChild variant="cta" size="xl" className="mt-6">
            <Link to="/auth">Go to sign in</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
