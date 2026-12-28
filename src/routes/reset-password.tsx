import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { TextField } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Choose a new password", "Choose a new password for your Fundora Recovery client area."),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fromLink =
      window.location.hash.includes("type=recovery") || new URLSearchParams(window.location.search).has("code");
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setState(fromLink || data.session ? "ready" : "invalid");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    if (password.length < 8) return setFailure("Your new password needs at least 8 characters.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setFailure("Your password was not changed. The link may have expired — please request a new one.");
      return;
    }
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="page-enter bg-mist">
      <div className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <div className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <h1 className="text-3xl font-semibold">Choose a new password</h1>
          {state === "checking" ? (
            <p role="status" className="mt-4 text-muted-foreground">
              Checking your link…
            </p>
          ) : null}
          {state === "invalid" ? (
            <>
              <p className="mt-4 text-muted-foreground">
                This link is not valid or has expired. Request a new one from the sign-in page.
              </p>
              <Button asChild variant="cta" size="xl" className="mt-6">
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </>
          ) : null}
          {state === "ready" ? (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <TextField
                id="reset-password"
                label="New password"
                hint="At least 8 characters. Do not reuse your bank or email password."
                type="password"
                autoComplete="new-password"
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <InlineError message={failure} />
              <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full">
                {busy ? "Saving…" : "Save new password"}
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
