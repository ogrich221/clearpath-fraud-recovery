import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, LockKeyhole } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { GoogleButton } from "@/components/portal/GoogleButton";
import { TextField } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { LogoLoader } from "@/components/site/LogoLoader";
import { supabase } from "@/integrations/supabase/client";
import { canAccessAdmin, type AdminGate } from "@/lib/admin-access";
import { hasConfirmedEmail, type ClientAccessStatus } from "@/lib/client-access";
import { recordAdminLogin } from "@/lib/admin.functions";
import { pageHead } from "@/lib/seo";
import { recordActivity } from "@/lib/session";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { confirm?: boolean; pending?: boolean; suspended?: boolean } => {
    const truthy = (value: unknown) => value === true || value === "true" || value === "1";
    return {
      ...(truthy(search["confirm"]) ? { confirm: true } : {}),
      ...(truthy(search["pending"]) ? { pending: true } : {}),
      ...(truthy(search["suspended"]) ? { suspended: true } : {}),
    };
  },
  head: () => pageHead("Client sign in", "Sign in to your secure Fundora Recovery client area."),
  component: AuthPage,
});

const SUSPENDED_MESSAGE =
  "This account has been suspended, so the client area is not available. Please contact our team if you think this is a mistake.";
const PENDING_APPROVAL_MESSAGE =
  "Your account is waiting for authorization from an administrator. Once approved, you can sign in and enter your 6-digit PIN to access your client profile.";

type Step = "checking" | "sign-in" | "forgot" | "forgot-sent" | "pending-approval";

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const recordLogin = useServerFn(recordAdminLogin);
  const [step, setStep] = useState<Step>(() => (search.pending ? "pending-approval" : "checking"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const confirmationNotice = search.suspended
    ? SUSPENDED_MESSAGE
    : search.confirm
      ? "Please confirm your email address before opening your client area. Check your inbox for the confirmation link."
      : null;

  /** Administrators are routed by role; everyone needs a confirmed email address. */
  async function proceed(record: boolean) {
    const { data: gateData } = await supabase.rpc("admin_gate");
    const gate = gateData as unknown as AdminGate | null;
    if (gate?.has_role) {
      if (!canAccessAdmin(gate)) {
        await supabase.auth.signOut();
        setFailure("Please confirm your administrator email address before signing in.");
        setStep("sign-in");
        return;
      }
      if (record) {
        try {
          await recordLogin();
        } catch (error) {
          console.error(error);
        }
      }
      await navigate({ to: "/admin", replace: true });
      return;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (!userData.user) {
      // The saved session is no longer accepted, for example after the account was suspended.
      await supabase.auth.signOut({ scope: "local" });
      setFailure(
        userError?.code === "user_banned"
          ? SUSPENDED_MESSAGE
          : "Your session has ended. Please sign in again.",
      );
      setStep("sign-in");
      return;
    }
    if (!hasConfirmedEmail(userData.user)) {
      await supabase.auth.signOut();
      setFailure("Please confirm your email address before opening your client area. Check your inbox for the confirmation link.");
      setStep("sign-in");
      return;
    }
    const { data: accessData, error: accessError } = await supabase.rpc("client_access_status");
    const access = !accessError && accessData ? (accessData as unknown as ClientAccessStatus) : null;
    const appApproved = userData.user.app_metadata?.["approved"] === true;
    const isSuspended = access?.suspended === true;
    const isApproved = access?.approved === true || appApproved;
    if (isSuspended) {
      await supabase.auth.signOut();
      setFailure(SUSPENDED_MESSAGE);
      setStep("sign-in");
      return;
    }
    if (!isApproved) {
      await supabase.auth.signOut();
      setFailure(null);
      setStep("pending-approval");
      return;
    }
    if (record) await recordActivity("signed_in");
    await navigate({ to: "/portal", replace: true });
  }

  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) void proceed(false);
      else setStep(search.pending ? "pending-approval" : "sign-in");
    });
    return () => {
      cancelled = true;
    };
    // Runs once on arrival, including the return from Google.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    if (!email.trim() || !password) return setFailure("Please enter your email address and password.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error?.code === "user_banned") {
      setFailure(SUSPENDED_MESSAGE);
      return;
    }
    if (error) {
      setFailure(
        "We could not sign you in. Check your email and password, and make sure you have confirmed your email address.",
      );
      return;
    }
    setPassword("");
    await proceed(true);
  }

  async function handleForgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    if (!email.trim()) return setFailure("Please enter your email address.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) return setFailure("We could not send the email just now. Please try again in a few minutes.");
    setStep("forgot-sent");
  }


  return (
    <div className="page-enter bg-mist">
      <div className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <div className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <span className="grid size-12 place-content-center rounded-full bg-teal-wash text-teal-deep">
            <LockKeyhole aria-hidden="true" className="size-6" />
          </span>

          {step === "checking" ? (
            <LogoLoader label="Checking whether you are signed in…" />
          ) : null}

          {step === "pending-approval" ? (
            <div role="status" className="mt-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-notice px-3 py-1 text-xs font-semibold uppercase tracking-wider text-notice-foreground">
                <Clock aria-hidden="true" className="size-3.5" />
                Pending review
              </div>
              <h1 className="mt-4 text-3xl font-semibold">Waiting for authorization</h1>
              <p className="mt-3 text-muted-foreground">{PENDING_APPROVAL_MESSAGE}</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="cta"
                  size="xl"
                  onClick={() => {
                    setFailure(null);
                    setStep("sign-in");
                  }}
                >
                  Back to sign in
                </Button>
                <Button asChild variant="outline" size="xl">
                  <Link to="/">Return to homepage</Link>
                </Button>
              </div>
            </div>
          ) : null}

          {step === "sign-in" ? (
            <>
              <h1 className="mt-5 text-3xl font-semibold">Client sign in</h1>
              <p className="mt-2 text-muted-foreground">Sign in to see your case, documents and messages.</p>
              <form onSubmit={handleSignIn} noValidate className="mt-7 space-y-5">
                <TextField
                  id="auth-email"
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <TextField
                  id="auth-password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <InlineError message={failure ?? confirmationNotice} />
                <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full">
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setFailure(null);
                  setStep("forgot");
                }}
                className="mt-4 cursor-pointer font-semibold text-teal-deep underline underline-offset-4"
              >
                Forgot your password?
              </button>
              <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
              </div>
              <GoogleButton
                label="Sign in with Google"
                onSignedIn={() => void proceed(true)}
                onError={(message) => setFailure(message)}
              />
              <p className="mt-6 text-[0.95rem] text-muted-foreground">
                New here?{" "}
                <Link to="/start-claim" className="font-semibold text-teal-deep underline underline-offset-4">
                  Start your claim
                </Link>
              </p>
            </>
          ) : null}

          {step === "forgot" ? (
            <>
              <h1 className="mt-5 text-3xl font-semibold">Reset your password</h1>
              <p className="mt-2 text-muted-foreground">
                Enter your email address and we will send you a link to choose a new password.
              </p>
              <form onSubmit={handleForgot} noValidate className="mt-7 space-y-5">
                <TextField
                  id="auth-reset-email"
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <InlineError message={failure} />
                <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full">
                  {busy ? "Sending…" : "Send reset link"}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setFailure(null);
                  setStep("sign-in");
                }}
                className="mt-4 cursor-pointer font-semibold text-teal-deep underline underline-offset-4"
              >
                Back to sign in
              </button>
            </>
          ) : null}

          {step === "forgot-sent" ? (
            <div role="status">
              <h1 className="mt-5 text-3xl font-semibold">Check your email</h1>
              <p className="mt-2 text-muted-foreground">
                If an account exists for that address, a link to choose a new password is on its way. It can take
                a few minutes.
              </p>
              <button
                type="button"
                onClick={() => setStep("sign-in")}
                className="mt-5 cursor-pointer font-semibold text-teal-deep underline underline-offset-4"
              >
                Back to sign in
              </button>
            </div>
          ) : null}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          We will never ask for your password, or any code, by phone, email or message.
        </p>
      </div>
    </div>
  );
}
