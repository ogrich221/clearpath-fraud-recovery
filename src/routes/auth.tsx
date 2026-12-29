import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { GoogleButton } from "@/components/portal/GoogleButton";
import { TextField } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { LogoLoader } from "@/components/site/LogoLoader";
import { supabase } from "@/integrations/supabase/client";
import { recordAdminLogin } from "@/lib/admin.functions";
import { pageHead } from "@/lib/seo";
import { needsSecondFactor, recordActivity } from "@/lib/session";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Client sign in", "Sign in to your secure Fundora Recovery client area."),
  component: AuthPage,
});

type Step = "checking" | "sign-in" | "code" | "forgot" | "forgot-sent";

function AuthPage() {
  const navigate = useNavigate();
  const recordLogin = useServerFn(recordAdminLogin);
  const [step, setStep] = useState<Step>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Moves on once a session exists: to the code step when two-factor is on, otherwise into the client area. */
  async function proceed(record: boolean) {
    if (await needsSecondFactor()) {
      setStep("code");
      return;
    }
    // The administrator is sent to the dashboard; the server confirms who that is.
    const { data: gateData } = await supabase.rpc("admin_gate");
    const gate = gateData as unknown as { has_role: boolean; has_factor: boolean; verified: boolean } | null;
    if (gate?.has_role) {
      if (!gate.has_factor) {
        await navigate({ to: "/admin-security", replace: true });
        return;
      }
      if (!gate.verified) {
        await supabase.auth.signOut();
        setFailure("Your administrator session has expired. Please sign in again.");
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
    if (record) await recordActivity("signed_in");
    await navigate({ to: "/portal", replace: true });
  }

  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) void proceed(false);
      else setStep("sign-in");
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
    if (error) {
      setFailure(
        "We could not sign you in. Check your email and password, and make sure you have confirmed your email address.",
      );
      return;
    }
    setPassword("");
    await proceed(true);
  }

  async function handleCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    if (!/^\d{6}$/.test(code)) return setFailure("Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = data?.totp.find((item) => item.status === "verified");
    if (!factor) {
      setBusy(false);
      return setFailure("We could not find your authenticator. Please sign in again.");
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    setBusy(false);
    if (error) return setFailure("That code was not accepted. Check the app and try the newest code.");
    setCode("");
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

  async function cancelCode() {
    await supabase.auth.signOut();
    setCode("");
    setFailure(null);
    setStep("sign-in");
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
                <InlineError message={failure} />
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

          {step === "code" ? (
            <>
              <h1 className="mt-5 text-3xl font-semibold">Enter your code</h1>
              <p className="mt-2 text-muted-foreground">
                Open your authenticator app and enter the 6-digit code for Fundora Recovery.
              </p>
              <form onSubmit={handleCode} noValidate className="mt-7 space-y-5">
                <TextField
                  id="auth-code"
                  label="6-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
                <InlineError message={failure} />
                <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full">
                  {busy ? "Checking…" : "Continue"}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => void cancelCode()}
                className="mt-4 cursor-pointer font-semibold text-teal-deep underline underline-offset-4"
              >
                Sign in as someone else
              </button>
              <p className="mt-4 text-sm text-muted-foreground">
                Administrator without your authenticator?{" "}
                <Link to="/admin-security" className="font-semibold text-teal-deep underline underline-offset-4">
                  Use a backup code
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
