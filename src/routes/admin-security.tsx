import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { TextField } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
import { LogoLoader } from "@/components/site/LogoLoader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { recordAdminLogin, redeemBackupCode } from "@/lib/admin.functions";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/admin-security")({
  head: () => ({
    meta: [...pageHead("Administrator security", "Two-factor setup for the Fundora Recovery administrator.").meta, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminSecurity,
});

type State = "checking" | "not-admin" | "enrol" | "backup" | "ready";

interface Gate {
  has_role: boolean;
  has_factor: boolean;
  verified: boolean;
}

/**
 * Where the administrator sets up two-factor authentication, or uses a backup code after losing
 * their authenticator. It shows nothing useful to anyone else: the server decides who is the administrator.
 */
function AdminSecurity() {
  const navigate = useNavigate();
  const redeem = useServerFn(redeemBackupCode);
  const recordLogin = useServerFn(recordAdminLogin);
  const [state, setState] = useState<State>("checking");
  const [enrolment, setEnrolment] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return setState("not-admin");
    const { data, error } = await supabase.rpc("admin_gate");
    const gate = data as unknown as Gate | null;
    if (error || !gate || !gate.has_role) return setState("not-admin");
    if (!gate.has_factor) return setState("enrol");
    setState(gate.verified ? "ready" : "backup");
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  async function startEnrolment() {
    setFailure(null);
    setBusy(true);
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const factor of existing?.all ?? []) {
      if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Admin authenticator ${Date.now()}` });
    setBusy(false);
    if (error || !data) return setFailure("Two-factor setup could not be started. Please sign out, sign in again and retry.");
    setEnrolment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirmEnrolment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrolment) return;
    setFailure(null);
    if (!/^\d{6}$/.test(code)) return setFailure("Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrolment.factorId, code });
    if (error) {
      setBusy(false);
      return setFailure("That code was not accepted. Check the app and try the newest code.");
    }
    try {
      await recordLogin();
    } catch (loginError) {
      console.error(loginError);
    }
    setBusy(false);
    await navigate({ to: "/admin/settings", replace: true });
  }

  async function useBackupCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    setBusy(true);
    try {
      const result = await redeem({ data: { code: backup } });
      if (!result.ok) {
        setFailure("That backup code was not accepted. Each code works once.");
        return;
      }
      setBackup("");
      await supabase.auth.refreshSession();
      setState("enrol");
    } catch {
      setFailure("The code could not be checked. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-enter bg-mist">
      <div className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <div className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          {state === "checking" ? <LogoLoader label="Checking your access…" /> : null}

          {state === "not-admin" ? (
            <>
              <h1 className="text-2xl font-semibold">Administrator only</h1>
              <p className="mt-3 text-muted-foreground">
                This page is for the Fundora Recovery administrator. Sign in with the administrator account to continue.
              </p>
              <Button asChild variant="cta" size="xl" className="mt-6">
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </>
          ) : null}

          {state === "ready" ? (
            <>
              <ShieldCheck aria-hidden="true" className="size-10 text-teal-deep" />
              <h1 className="mt-4 text-2xl font-semibold">Two-factor authentication is on</h1>
              <Button asChild variant="cta" size="xl" className="mt-6">
                <Link to="/admin">Open the admin dashboard</Link>
              </Button>
            </>
          ) : null}

          {state === "enrol" ? (
            <>
              <h1 className="text-2xl font-semibold">Set up two-factor authentication</h1>
              <p className="mt-3 text-muted-foreground">
                The admin dashboard cannot be opened without it. You need an authenticator app on your phone.
              </p>
              {enrolment ? (
                <form onSubmit={confirmEnrolment} noValidate className="mt-6 space-y-5">
                  <img src={enrolment.qr} alt="QR code to scan with your authenticator app" width={176} height={176} className="rounded-lg border bg-white p-2" />
                  <p className="text-sm text-muted-foreground">
                    Setup key: <span className="break-all font-mono font-semibold text-foreground">{enrolment.secret}</span>
                  </p>
                  <TextField
                    id="admin-enrol-code"
                    label="6-digit code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  />
                  <InlineError message={failure} />
                  <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full">
                    {busy ? "Checking…" : "Turn on and continue"}
                  </Button>
                </form>
              ) : (
                <>
                  <InlineError message={failure} />
                  <Button type="button" variant="cta" size="xl" disabled={busy} className="mt-6 w-full" onClick={() => void startEnrolment()}>
                    {busy ? "Starting…" : "Start setup"}
                  </Button>
                </>
              )}
            </>
          ) : null}

          {state === "backup" ? (
            <>
              <h1 className="text-2xl font-semibold">Use a backup code</h1>
              <p className="mt-3 text-muted-foreground">
                Lost your authenticator? Enter one unused backup code. Your old authenticator is removed and you set
                up a new one straight away. If you still have the app,{" "}
                <Link to="/auth" className="font-semibold text-teal-deep underline underline-offset-4">
                  enter its code instead
                </Link>
                .
              </p>
              <form onSubmit={useBackupCode} noValidate className="mt-6 space-y-5">
                <TextField
                  id="admin-backup-code"
                  label="Backup code"
                  hint="In the form XXXXX-XXXXX."
                  autoComplete="off"
                  maxLength={20}
                  value={backup}
                  onChange={(e) => setBackup(e.target.value)}
                />
                <InlineError message={failure} />
                <Button type="submit" variant="cta" size="xl" disabled={busy || backup.trim().length < 8} className="w-full">
                  {busy ? "Checking…" : "Use backup code"}
                </Button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
