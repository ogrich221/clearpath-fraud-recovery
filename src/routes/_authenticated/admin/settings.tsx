import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, Copy, KeyRound, ShieldCheck, TimerReset } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminTitle, Card, DataState, ReasonDialog, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdmin, useAdminAction, useAdminQuery } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";
import { adminBackupCodeStatus, adminGenerateBackupCodes } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({ meta: [{ title: "Settings | Fundora Recovery admin" }] }),
  component: AdminSettings,
});

function AdminSettings() {
  const protections = [
    { icon: ShieldCheck, title: "Two-factor authentication is required", body: "The dashboard cannot be opened without a code from your authenticator app. It cannot be switched off." },
    { icon: TimerReset, title: "Session timeouts", body: "You are signed out after 15 minutes without activity, and must enter a new code 12 hours after the last one." },
    { icon: BellRing, title: "Login alerts", body: "An email is sent to the project owner each time the administrator signs in or uses a backup code." },
  ];
  return (
    <>
      <AdminTitle title="Settings" intro="Security for the single administrator account. There are no other staff accounts or roles." />
      <div className="space-y-6">
        <Card title="Protections in place">
          <ul className="grid gap-5 md:grid-cols-3">
            {protections.map((item) => (
              <li key={item.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <item.icon aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-[0.95rem] text-muted-foreground">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <BackupCodes />
        <Authenticator />
        <Password />
      </div>
    </>
  );
}

function BackupCodes() {
  const status = useServerFn(adminBackupCodeStatus);
  const generate = useServerFn(adminGenerateBackupCodes);
  const { run } = useAdminAction();
  const [codes, setCodes] = useState<string[] | null>(null);
  const query = useAdminQuery(["backup-codes"], () => status(), () => ({ remaining: 8 }));

  return (
    <Card
      title="Backup codes"
      description="Single-use codes for when you cannot use your authenticator app. Using one resets the authenticator so you set up a new one."
    >
      <DataState query={query}>
        {(data) => (
          <>
            <p className="font-semibold">
              {data.remaining === 0 ? "You have no unused backup codes. Generate a set now." : `${data.remaining} unused ${data.remaining === 1 ? "code" : "codes"} remaining.`}
            </p>
            <div className="mt-4">
              <ReasonDialog
                trigger="Generate new backup codes"
                variant="cta"
                title="Generate new backup codes?"
                description="Any earlier codes stop working. The new codes are shown once — store them somewhere safe and offline."
                confirmLabel="Generate codes"
                onConfirm={(_reason) =>
                  run(async () => {
                    const result = await generate();
                    setCodes(result.codes);
                  }, "New backup codes generated.")
                }
              />
            </div>
          </>
        )}
      </DataState>
      {codes ? (
        <div className="mt-5 rounded-xl border border-notice-border bg-notice p-4 text-notice-foreground">
          <p className="font-semibold">Save these now. They will not be shown again.</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-base sm:grid-cols-5">
            {codes.map((code) => (
              <li key={code} className="rounded-md bg-background px-2 py-1.5 text-center text-foreground">
                {code}
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            className="mt-4 h-10 bg-background"
            onClick={() => void navigator.clipboard.writeText(codes.join("\n")).then(() => toast.success("Codes copied."))}
          >
            <Copy aria-hidden="true" /> Copy codes
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

function Authenticator() {
  const { isSample } = useAdmin();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function replace() {
    setBusy(true);
    const { data } = await supabase.auth.mfa.listFactors();
    for (const factor of data?.totp ?? []) await supabase.auth.mfa.unenroll({ factorId: factor.id });
    await supabase.auth.refreshSession();
    setBusy(false);
    await navigate({ to: "/admin-security", replace: true });
  }

  return (
    <Card title="Authenticator app" description="Moving to a new phone? Replace the authenticator. The dashboard stays locked until the new one is set up.">
      <Button type="button" variant="outline" className="h-11" disabled={isSample || busy} onClick={() => void replace()}>
        {busy ? "Working…" : "Replace authenticator"}
      </Button>
    </Card>
  );
}

function Password() {
  const { isSample } = useAdmin();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (next.length < 12) {
      toast.error("Use at least 12 characters for the administrator password.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setBusy(false);
    if (error) {
      toast.error("The password was not changed. Check your current password and try again.");
      return;
    }
    setCurrent("");
    setNext("");
    toast.success("Password changed.");
  }

  return (
    <Card title="Password" description="At least 12 characters, used nowhere else.">
      <form onSubmit={handleSubmit} className="grid max-w-xl gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="admin-current-password" className="font-semibold">
            Current password
          </Label>
          <div className="mt-2">
            <Input id="admin-current-password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <Label htmlFor="admin-new-password" className="font-semibold">
            New password
          </Label>
          <div className="mt-2">
            <Input id="admin-new-password" type="password" autoComplete="new-password" required maxLength={72} value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="cta" className="h-11" disabled={isSample || busy}>
            <KeyRound aria-hidden="true" /> {busy ? "Saving…" : "Change password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
