import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, History, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { TextField } from "@/components/portal/fields";
import { EmptyState, InlineError, PageTitle, Panel } from "@/components/portal/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { ACTIVITY_LABELS, formatDateTime } from "@/lib/portal-data";
import { requestAccountDeletion } from "@/lib/portal.functions";
import { recordActivity } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/portal/settings")({
  head: () => ({ meta: [{ title: "Settings | Fundora Recovery client area" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <>
      <PageTitle title="Settings" intro="Keep your account secure and choose how we contact you." />
      <div className="space-y-6">
        <PasswordPanel />
        <TwoFactorPanel />
        <NotificationsPanel />
        <DataPanel />
        <ActivityPanel />
      </div>
    </>
  );
}

function PasswordPanel() {
  const { refresh } = usePortal();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    if (current.length === 0) return setFailure("Please enter your current password.");
    if (next.length < 8) return setFailure("Your new password needs at least 8 characters.");
    if (next === current) return setFailure("Your new password must be different from the current one.");
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setSaving(false);
    if (error) {
      setFailure("Your password was not changed. Check your current password and try again.");
      return;
    }
    setCurrent("");
    setNext("");
    await recordActivity("password_changed");
    await refresh();
    toast.success("Password changed.");
  }

  return (
    <Panel
      title="Password"
      description="Use a password you do not use anywhere else — never your bank or email password."
    >
      <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-5">
        <TextField
          id="settings-current-password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <TextField
          id="settings-new-password"
          label="New password"
          hint="At least 8 characters."
          type="password"
          autoComplete="new-password"
          maxLength={72}
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <InlineError message={failure} />
        <Button type="submit" variant="cta" size="xl" disabled={saving}>
          <KeyRound aria-hidden="true" /> {saving ? "Saving…" : "Change password"}
        </Button>
      </form>
    </Panel>
  );
}

interface Enrolment {
  factorId: string;
  qr: string;
  secret: string;
}

function TwoFactorPanel() {
  const { userId, refresh } = usePortal();
  const queryClient = useQueryClient();
  const factorsKey = ["two-factor", userId];
  const factors = useQuery({
    queryKey: factorsKey,
    queryFn: async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      return data.totp.filter((factor) => factor.status === "verified");
    },
  });
  const [enrolment, setEnrolment] = useState<Enrolment | null>(null);
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setFailure(null);
    setBusy(true);
    // Clear any setup that was started but never finished.
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const factor of existing?.all ?? []) {
      if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Authenticator app ${Date.now()}`,
    });
    setBusy(false);
    if (error || !data) {
      setFailure("Two-factor setup could not be started. Please try again.");
      return;
    }
    setEnrolment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrolment) return;
    setFailure(null);
    if (!/^\d{6}$/.test(code)) return setFailure("Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrolment.factorId, code });
    setBusy(false);
    if (error) {
      setFailure("That code was not accepted. Check the app and try the newest code.");
      return;
    }
    setEnrolment(null);
    setCode("");
    await recordActivity("two_factor_enabled");
    await queryClient.invalidateQueries({ queryKey: factorsKey });
    await refresh();
    toast.success("Two-factor authentication is on.");
  }

  async function turnOff(factorId: string) {
    setFailure(null);
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) {
      setFailure("Two-factor authentication could not be turned off. Please sign out, sign in again and retry.");
      return;
    }
    await supabase.auth.refreshSession();
    await recordActivity("two_factor_disabled");
    await queryClient.invalidateQueries({ queryKey: factorsKey });
    await refresh();
    toast.success("Two-factor authentication is off.");
  }

  const active = factors.data?.[0];

  return (
    <Panel
      title="Two-factor authentication"
      description="Adds a 6-digit code from an authenticator app each time you sign in. The code is only ever typed on this site’s sign-in page — we will never ask for it by phone, email or message."
    >
      {factors.isPending ? (
        <Skeleton className="h-12 w-64" />
      ) : factors.isError ? (
        <div>
          <InlineError message="We could not check your two-factor status." />
          <Button type="button" variant="outline" className="mt-4 h-11" onClick={() => void factors.refetch()}>
            Try again
          </Button>
        </div>
      ) : active ? (
        <div>
          <p className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 font-semibold">
            <ShieldCheck aria-hidden="true" className="size-5 text-teal-deep" />
            Two-factor authentication is on.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="outline" className="mt-4 h-11" disabled={busy}>
                Turn off two-factor authentication
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Turn off two-factor authentication?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your account will be protected by your password only.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it on</AlertDialogCancel>
                <AlertDialogAction onClick={() => void turnOff(active.id)}>Turn off</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : enrolment ? (
        <form onSubmit={confirm} noValidate className="max-w-md space-y-5">
          <ol className="list-decimal space-y-2 pl-5 text-[0.95rem]">
            <li>Open an authenticator app on your phone.</li>
            <li>Scan this code, or type the setup key into the app.</li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
          <img
            src={enrolment.qr}
            alt="QR code to scan with your authenticator app"
            width={176}
            height={176}
            className="rounded-lg border bg-white p-2"
          />
          <p className="text-sm text-muted-foreground">
            Setup key: <span className="break-all font-mono font-semibold text-foreground">{enrolment.secret}</span>
          </p>
          <TextField
            id="settings-two-factor-code"
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <InlineError message={failure} />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="cta" size="xl" disabled={busy}>
              {busy ? "Checking…" : "Turn on"}
            </Button>
            <Button type="button" variant="outline" size="xl" onClick={() => setEnrolment(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <p className="font-semibold">Two-factor authentication is off.</p>
          <Button type="button" variant="cta" size="xl" className="mt-4" disabled={busy} onClick={() => void start()}>
            <ShieldCheck aria-hidden="true" /> {busy ? "Starting…" : "Set up two-factor authentication"}
          </Button>
          <InlineError message={failure} />
        </div>
      )}
      {active ? <InlineError message={failure} /> : null}
    </Panel>
  );
}

function NotificationsPanel() {
  const { data, isSample, userId, refresh } = usePortal();
  const [saving, setSaving] = useState(false);

  async function save(change: { notify_case_updates: boolean } | { notify_messages: boolean }) {
    setSaving(true);
    const { error } = await supabase.from("profiles").update(change).eq("id", userId);
    setSaving(false);
    if (error) {
      toast.error("That preference could not be saved. Please try again.");
      return;
    }
    await refresh();
    toast.success("Preference saved.");
  }

  const rows = [
    {
      id: "notify-case-updates",
      label: "Case updates",
      hint: "Email me when my case status or next steps change.",
      checked: data.profile?.notify_case_updates ?? true,
      onChange: (value: boolean) => void save({ notify_case_updates: value }),
    },
    {
      id: "notify-messages",
      label: "New messages",
      hint: "Email me when my case officer sends a message.",
      checked: data.profile?.notify_messages ?? true,
      onChange: (value: boolean) => void save({ notify_messages: value }),
    },
  ];

  return (
    <Panel
      title="Notification preferences"
      description="Emails only say that something is waiting in your client area. They never contain case details or payment links."
    >
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <Label htmlFor={row.id} className="text-base font-semibold">
                {row.label}
              </Label>
              <p id={`${row.id}-hint`} className="text-[0.95rem] text-muted-foreground">
                {row.hint}
              </p>
            </div>
            <Switch
              id={row.id}
              aria-describedby={`${row.id}-hint`}
              checked={row.checked}
              disabled={isSample || saving}
              onCheckedChange={row.onChange}
            />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function DataPanel() {
  const { data, isSample, refresh } = usePortal();
  const [failure, setFailure] = useState<string | null>(null);
  const request = useServerFn(requestAccountDeletion);
  const deletion = useMutation({
    mutationFn: request,
    onSuccess: async (result) => {
      if (!result.ok) {
        setFailure("Your request could not be sent. Please try again.");
        return;
      }
      await refresh();
      toast.success("Deletion request sent.");
    },
    onError: () => setFailure("Your request could not be sent. Please try again."),
  });

  async function download() {
    const copy = {
      exported_at: new Date().toISOString(),
      email: data.email,
      profile: data.profile,
      case: data.caseRecord,
      next_steps: data.steps,
      documents: data.documents.map((doc) => ({
        file_name: doc.file_name,
        size_bytes: doc.size_bytes,
        uploaded_at: doc.created_at,
      })),
      messages: data.messages,
      invoices_and_receipts: data.invoices,
      activity: data.activity,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fundora-recovery-my-data.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    await recordActivity("data_downloaded");
    await refresh();
  }

  return (
    <Panel title="Your data" description="Take a copy of what we hold about you, or ask us to delete your account.">
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold">Download your data</h3>
          <p className="mt-1 text-[0.95rem] text-muted-foreground">
            A file with your profile, case, messages, payments and activity. Uploaded documents can be downloaded
            one by one from Documents.
          </p>
          <Button type="button" variant="outline" className="mt-3 h-11" disabled={isSample} onClick={() => void download()}>
            <Download aria-hidden="true" /> Download my data
          </Button>
        </div>
        <div className="border-t pt-6">
          <h3 className="font-semibold">Request account deletion</h3>
          <p className="mt-1 text-[0.95rem] text-muted-foreground">
            We will confirm by email before anything is removed. Some records may have to be kept where the law
            requires it; we will tell you which.
          </p>
          {data.deletionRequested ? (
            <p role="status" className="mt-3 rounded-lg bg-mist p-3 font-medium">
              Your deletion request has been received and is waiting for our team.
            </p>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 h-11 text-destructive"
                  disabled={isSample || deletion.isPending}
                >
                  <Trash2 aria-hidden="true" /> {deletion.isPending ? "Sending…" : "Request account deletion"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Ask us to delete your account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This sends a request to our team. Work on your case will stop. Nothing is deleted until we
                    have confirmed with you by email.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep my account</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deletion.mutate({})}>Send request</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <InlineError message={failure} />
        </div>
      </div>
    </Panel>
  );
}

function ActivityPanel() {
  const { data } = usePortal();
  return (
    <Panel
      title="Recent activity"
      description="The latest actions on your account. If you see something you did not do, change your password and tell us."
    >
      {data.activity.length === 0 ? (
        <EmptyState icon={History} title="No activity recorded yet" body="Sign-ins, uploads and account changes will be listed here." />
      ) : (
        <ul className="divide-y">
          {data.activity.map((entry) => (
            <li key={entry.id} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
              <p className="min-w-0 break-words font-medium">
                {ACTIVITY_LABELS[entry.action] ?? entry.action}
                {entry.detail ? <span className="font-normal text-muted-foreground"> — {entry.detail}</span> : null}
              </p>
              <p className="text-sm text-muted-foreground">{formatDateTime(entry.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
