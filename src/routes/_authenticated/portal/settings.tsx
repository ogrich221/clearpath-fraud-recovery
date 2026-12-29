import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Eye, EyeOff, History, KeyRound, MailCheck, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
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
import { Switch } from "@/components/ui/switch";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { profilePinSchema } from "@/lib/claim-schema";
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
      <PageTitle title="Settings" intro="Manage your password, contact preferences and personal data." />
      <div className="space-y-6">
        <PinPanel />
        <PasswordPanel />
        <EmailAccessPanel />
        <NotificationsPanel />
        <DataPanel />
        <ActivityPanel />
      </div>
    </>
  );
}

function PinPanel() {
  const { data, userId, isSample, refresh } = usePortal();
  const [metaPin, setMetaPin] = useState("");
  useEffect(() => {
    if (isSample) return;
    void supabase.auth.getUser().then(({ data: authData }) => {
      const val = authData.user?.user_metadata?.["profile_pin"];
      if (typeof val === "string") setMetaPin(val);
    });
  }, [isSample, data.profile]);

  const savedPin = data.profile?.profile_pin || metaPin;
  const [reveal, setReveal] = useState(false);
  const [nextPin, setNextPin] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSavePin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const parsed = profilePinSchema.safeParse(nextPin);
    if (!parsed.success) {
      setFailure(parsed.error.issues[0]?.message ?? "Please enter a 6-digit numeric PIN.");
      return;
    }
    setSaving(true);
    const authRes = await supabase.auth.updateUser({ data: { profile_pin: parsed.data } });
    const { error } = await supabase
      .from("profiles")
      .update({ profile_pin: parsed.data })
      .eq("id", userId);
    setSaving(false);
    if (authRes.error && error) {
      setFailure("Could not update your 6-digit PIN. Please try again.");
      return;
    }
    setMetaPin(parsed.data);
    setNextPin("");
    await refresh();
    toast.success("Profile PIN updated.");
  }

  return (
    <Panel
      title="6-digit Profile PIN"
      description="Your 6-digit PIN is required to unlock your client profile after sign-in. You can check or change it here."
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-mist p-4">
        <div className="flex items-center gap-3">
          <ShieldCheck aria-hidden="true" className="size-5 text-teal-deep" />
          <div>
            <p className="text-sm text-muted-foreground">Current Profile PIN</p>
            <p className="font-mono text-lg font-semibold tracking-[0.25em]">
              {savedPin ? (reveal ? savedPin : "••••••") : "Not set"}
            </p>
          </div>
        </div>
        {savedPin ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReveal((prev) => !prev)}
          >
            {reveal ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            {reveal ? "Hide PIN" : "Check PIN"}
          </Button>
        ) : null}
      </div>

      <form onSubmit={handleSavePin} noValidate className="mt-5 max-w-md space-y-4">
        <TextField
          id="settings-profile-pin"
          label="Set a new 6-digit PIN"
          hint="Enter 6 numeric digits (0–9)."
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={nextPin}
          onChange={(e) => setNextPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          disabled={isSample || saving}
        />
        <InlineError message={failure} />
        <Button type="submit" variant="cta" size="xl" disabled={isSample || saving}>
          <KeyRound aria-hidden="true" /> {saving ? "Saving…" : "Update 6-digit PIN"}
        </Button>
      </form>
    </Panel>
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

function EmailAccessPanel() {
  const { data, isSample } = usePortal();

  return (
    <Panel
      title="Email confirmation"
      description="Your confirmed email address is your account identity. No authenticator app or security code is required."
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl bg-teal-wash p-4">
        <MailCheck aria-hidden="true" className="size-6 text-teal-deep" />
        <div className="min-w-0">
          <p className="break-words font-semibold">{data.email}</p>
          <p className="text-sm text-muted-foreground">{isSample ? "Sample email address" : "Email confirmed"}</p>
        </div>
      </div>
      <p className="mt-4 text-[0.95rem] text-muted-foreground">
        To change your email address, message your case officer so we can verify the request.
      </p>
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
          {!data.deletionRequested && data.deletionDeclined ? (
            <div role="status" className="mt-3 rounded-lg border border-notice-border bg-notice p-3 text-[0.95rem] text-notice-foreground">
              <p className="font-semibold">
                Your earlier deletion request was declined
                {data.deletionDeclined.resolvedAt ? ` on ${formatDateTime(data.deletionDeclined.resolvedAt)}` : ""}.
              </p>
              {data.deletionDeclined.note ? (
                <p className="mt-1 break-words">Reason given by our team: {data.deletionDeclined.note}</p>
              ) : null}
              <p className="mt-1">You can message your case officer about it, or send a new request below.</p>
            </div>
          ) : null}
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
