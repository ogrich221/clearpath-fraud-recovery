import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { LogoLoader } from "@/components/site/LogoLoader";
import { Wordmark } from "@/components/site/Wordmark";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { usePortal } from "@/hooks/use-portal";
import { supabase } from "@/integrations/supabase/client";
import { profilePinSchema } from "@/lib/claim-schema";
import type { ClientAccessStatus } from "@/lib/client-access";
import { clearPinUnlocked, isPinUnlocked, markPinUnlocked } from "@/lib/pin-gate";

import { InlineError } from "./ui";

export function PinGate({ userId, children }: { userId: string; children: ReactNode }) {
  const { isSample, refresh } = usePortal();
  const [unlocked, setUnlocked] = useState(() => isSample || isPinUnlocked(userId));
  const [checking, setChecking] = useState(!unlocked);
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isSample || isPinUnlocked(userId)) {
      setUnlocked(true);
      setChecking(false);
      return;
    }
    let cancelled = false;
    setChecking(true);
    void (async () => {
      try {
        const [{ data: statusData, error: statusError }, { data: authData }] = await Promise.all([
          supabase.rpc("client_access_status"),
          supabase.auth.getUser(),
        ]);
        if (cancelled) return;
        const status = !statusError && statusData
          ? (statusData as unknown as ClientAccessStatus & { has_pin?: boolean })
          : null;
        const metaPin = authData.user?.user_metadata?.["profile_pin"];
        const hasMetaPin = typeof metaPin === "string" && /^\d{6}$/.test(metaPin);
        setHasPin(status?.has_pin === true || hasMetaPin);
      } catch {
        if (!cancelled) setHasPin(true);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isSample]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = profilePinSchema.safeParse(pin);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter your 6-digit PIN.");
      return;
    }
    setBusy(true);
    try {
      if (hasPin === false) {
        const authSave = await supabase.auth.updateUser({ data: { profile_pin: parsed.data } });
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ profile_pin: parsed.data })
          .eq("id", userId);
        if (authSave.error && updateError) {
          setError("Could not save your 6-digit PIN. Please try again.");
          return;
        }
        await refresh();
        markPinUnlocked(userId);
        setUnlocked(true);
        return;
      }

      const { data: ok, error: rpcError } = await supabase.rpc("verify_profile_pin", {
        _pin: parsed.data,
      });
      if (!rpcError) {
        if (!ok) {
          setError("Incorrect 6-digit PIN. Please check and try again.");
          setPin("");
          return;
        }
        markPinUnlocked(userId);
        setUnlocked(true);
        return;
      }

      // Fallback if 0008 migration RPC isn't deployed yet: verify against auth user_metadata.profile_pin
      const { data: authData } = await supabase.auth.getUser();
      const metaPin = authData.user?.user_metadata?.["profile_pin"];
      if (typeof metaPin === "string" && metaPin === parsed.data) {
        markPinUnlocked(userId);
        setUnlocked(true);
        return;
      }
      setError("Incorrect 6-digit PIN. Please check and try again.");
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    clearPinUnlocked(userId);
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  if (unlocked) return <>{children}</>;
  if (checking) return <LogoLoader fullScreen label="Checking profile security…" />;

  const creatingPin = hasPin === false;

  return (
    <div className="min-h-screen bg-mist px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-md rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <Wordmark />
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <LogOut aria-hidden="true" className="size-4" /> Log out
          </button>
        </div>

        <div className="mt-7 flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-content-center rounded-xl bg-teal-wash text-teal-deep">
            {creatingPin ? (
              <ShieldCheck aria-hidden="true" className="size-5" />
            ) : (
              <KeyRound aria-hidden="true" className="size-5" />
            )}
          </span>
          <div>
            <h1 className="text-2xl font-semibold">
              {creatingPin ? "Set your 6-digit Profile PIN" : "Enter your 6-digit PIN"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {creatingPin
                ? "Create a 6-digit PIN to protect access to your client profile."
                : "Enter your 6-digit Profile PIN to unlock your client profile."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              inputMode="numeric"
              pattern="^[0-9]*$"
              value={pin}
              onChange={(value) => setPin(value.replace(/\D/g, "").slice(0, 6))}
              aria-label="6-digit Profile PIN"
              autoFocus
            >
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <InputOTPSlot
                    key={index}
                    index={index}
                    className="h-12 w-11 text-lg font-semibold sm:h-13 sm:w-12"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>

          <InlineError message={error} />

          <Button type="submit" variant="cta" size="xl" className="w-full" disabled={busy}>
            {busy
              ? creatingPin
                ? "Saving PIN…"
                : "Verifying…"
              : creatingPin
                ? "Save PIN & open profile"
                : "Unlock profile"}
          </Button>
        </form>
      </div>
    </div>
  );
}
