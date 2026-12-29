import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, KeyRound, MailCheck, TimerReset } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminTitle, Card, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdmin } from "@/hooks/use-admin";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  head: () => ({ meta: [{ title: "Settings | Fundora Recovery admin" }] }),
  component: AdminSettings,
});

function AdminSettings() {
  const protections = [
    { icon: MailCheck, title: "Confirmed email required", body: "Only the single administrator account with a confirmed email address can open the dashboard." },
    { icon: TimerReset, title: "Session timeouts", body: "You are signed out after 15 minutes without activity." },
    { icon: BellRing, title: "Login alerts", body: "An email is sent to the project owner each time the administrator signs in." },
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
        <Password />
      </div>
    </>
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
