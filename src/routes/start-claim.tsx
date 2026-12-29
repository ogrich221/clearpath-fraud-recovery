import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, Lock, MailCheck, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { GoogleButton } from "@/components/portal/GoogleButton";
import { CountryField } from "@/components/portal/CountryField";
import { FieldShell, TextField, fieldClass, fieldErrors } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
import { PageHeader } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NEVER_ASK, RECOVERY_DISCLAIMER } from "@/content/site";
import { supabase } from "@/integrations/supabase/client";
import { startClaimSchema } from "@/lib/claim-schema";
import { hasConfirmedEmail } from "@/lib/client-access";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/start-claim")({
  head: () =>
    pageHead(
      "Start your claim",
      "Open a secure Fundora Recovery client account with your personal and contact details. Backed by a 91% recovery success rate across eligible cases.",
    ),
  component: StartClaim,
});

const ORDER = ["firstName", "lastName", "country", "email", "phone", "password", "consent"] as const;

function StartClaim() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const values = { firstName, lastName, country, email, phone, password, consent };
  const current = startClaimSchema.safeParse(values);
  const currentErrors = current.success ? {} : fieldErrors(current.error.issues);
  const complete = ORDER.filter((key) => !currentErrors[key]).length;

  function validateField(id: string) {
    const key = id.replace("claim-", "");
    if (ORDER.some((field) => field === key)) {
      setErrors((previous) => {
        const next = { ...previous };
        if (currentErrors[key]) next[key] = currentErrors[key];
        else delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const parsed = startClaimSchema.safeParse({
      firstName,
      lastName,
      country,
      email,
      phone,
      password,
      consent,
    });
    if (!parsed.success) {
      const next = fieldErrors(parsed.error.issues);
      setErrors(next);
      const first = ORDER.find((key) => next[key]);
      if (first) document.getElementById(`claim-${first}`)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const fullName = `${parsed.data.firstName} ${parsed.data.lastName}`.trim();
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: {
            full_name: fullName,
            first_name: parsed.data.firstName,
            last_name: parsed.data.lastName,
            phone: parsed.data.phone,
            country: parsed.data.country,
          },
        },
      });
      if (error) {
        setFailure(
          error.status === 429
            ? "Too many attempts just now. Please wait a few minutes and try again."
            : "Your account could not be created. Please check your details and try again.",
        );
        return;
      }
      if (data.session && hasConfirmedEmail(data.user)) {
        await navigate({ to: "/portal", replace: true });
        return;
      }
      if (data.session) await supabase.auth.signOut();
      setSentTo(parsed.data.email);
    } catch {
      setFailure(
        "We could not connect to open your account. Your details are still here; please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-enter">
      <PageHeader
        eyebrow="Start your claim"
        title="Open your secure client account"
        intro={`Give us your personal and contact details. Once your email is confirmed you can tell us what happened, upload documents and follow your case. ${RECOVERY_DISCLAIMER}`}
      />
      <div className="bg-mist">
        <div className="mx-auto max-w-2xl px-5 py-14 sm:px-8 sm:py-20">
          {!sentTo ? (
            <ol className="mb-6 grid gap-3 sm:grid-cols-3" aria-label="How starting a claim works">
              <li className="rounded-xl border bg-card px-4 py-3 text-sm shadow-soft">
                <span className="font-semibold text-teal-deep">1. Create account</span>
                <p className="mt-0.5 text-muted-foreground">Enter your name and contact details below.</p>
              </li>
              <li className="rounded-xl border bg-card px-4 py-3 text-sm shadow-soft">
                <span className="font-semibold text-teal-deep">2. Confirm email</span>
                <p className="mt-0.5 text-muted-foreground">Activate your private client portal.</p>
              </li>
              <li className="rounded-xl border bg-card px-4 py-3 text-sm shadow-soft">
                <span className="font-semibold text-teal-deep">3. Submit evidence</span>
                <p className="mt-0.5 text-muted-foreground">Share your timeline and documents safely.</p>
              </li>
            </ol>
          ) : null}
          {sentTo ? (
            <div role="status" className="rounded-2xl border bg-card p-8 shadow-soft">
              <MailCheck aria-hidden="true" className="size-10 text-teal-deep" />
              <h2 className="mt-4 text-2xl font-semibold">Check your email to confirm</h2>
              <p className="mt-3 text-muted-foreground">
                We have sent a confirmation link to{" "}
                <strong className="text-foreground">{sentTo}</strong>. Open it to confirm your
                email address. Once an administrator approves your registration, you can sign in to
                access your client profile and submit your claim.
              </p>
              <p className="mt-3 font-medium">
                We will never ask for passwords, PINs, one-time codes, card numbers, seed phrases or
                remote access.
              </p>
              <Button asChild variant="cta" size="xl" className="mt-6">
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              onBlur={(event) => validateField(event.target.id)}
              onChange={(event) => {
                const target = event.target;
                if (target instanceof HTMLInputElement) {
                  const key = target.id.replace("claim-", "");
                  const parsed = startClaimSchema.safeParse({
                    ...values,
                    [key]: target.type === "checkbox" ? target.checked : target.value,
                  });
                  const next = parsed.success ? {} : fieldErrors(parsed.error.issues);
                  setErrors((previous) => {
                    if (!previous[key]) return previous;
                    const updated = { ...previous };
                    if (next[key]) updated[key] = next[key];
                    else delete updated[key];
                    return updated;
                  });
                }
              }}
              noValidate
              aria-busy={busy}
              className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8"
            >
              <div className="mb-6 border-b pb-6">
                <h2 className="text-2xl font-semibold">Your account details</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  All fields are required. Confirm your email after creating your account.
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium">Account setup</span>
                  <span className="text-muted-foreground">
                    {complete} of {ORDER.length} details complete
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Account details completed"
                  aria-valuenow={complete}
                  aria-valuemin={0}
                  aria-valuemax={ORDER.length}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist"
                >
                  <div
                    className="h-full rounded-full bg-teal-deep transition-all"
                    style={{ width: `${(complete / ORDER.length) * 100}%` }}
                  />
                </div>
              </div>
              <div
                role="note"
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-teal-wash p-4 text-[0.95rem]"
              >
                <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
                <p>
                  <strong>We never ask for:</strong> {NEVER_ASK.join(", ")}. The only password on
                  this page is a new one you create for this site.
                </p>
              </div>

              <fieldset className="mt-8">
                <legend className="font-display text-xl font-semibold">Personal details</legend>
                <div className="mt-5 space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                      id="claim-firstName"
                      label="First name"
                      autoComplete="given-name"
                      maxLength={50}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      error={errors["firstName"]}
                    />
                    <TextField
                      id="claim-lastName"
                      label="Last name"
                      autoComplete="family-name"
                      maxLength={50}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      error={errors["lastName"]}
                    />
                  </div>
                  <CountryField
                    id="claim-country"
                    label="Country you live in"
                    value={country}
                    onChange={(value) => {
                      setCountry(value);
                      setErrors((previous) => {
                        const next = { ...previous };
                        delete next["country"];
                        return next;
                      });
                    }}
                    disabled={busy}
                    error={errors["country"]}
                  />
                </div>
              </fieldset>

              <fieldset className="mt-10 border-t pt-8">
                <legend className="sr-only">Contact details</legend>
                <p aria-hidden="true" className="font-display text-xl font-semibold">
                  Contact details
                </p>
                <div className="mt-5 space-y-6">
                  <TextField
                    id="claim-email"
                    label="Email address"
                    hint="We send a confirmation link here. You will use it to sign in."
                    type="email"
                    autoComplete="email"
                    maxLength={255}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors["email"]}
                  />
                  <TextField
                    id="claim-phone"
                    label="Phone number"
                    hint="Include your country code, for example +1."
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    error={errors["phone"]}
                  />
                </div>
              </fieldset>

              <fieldset className="mt-10 border-t pt-8">
                <legend className="sr-only">Secure your account</legend>
                <p aria-hidden="true" className="font-display text-xl font-semibold">
                  Secure your account
                </p>
                <div className="mt-5">
                  <FieldShell
                    id="claim-password"
                    label="Create a password"
                    hint="At least 8 characters. Make it new — never reuse your bank or email password."
                    error={errors["password"]}
                  >
                    <div className="relative">
                      <Input
                        id="claim-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={72}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-invalid={errors["password"] ? true : undefined}
                        aria-describedby={
                          ["claim-password-hint", errors["password"] ? "claim-password-error" : ""]
                            .filter(Boolean)
                            .join(" ") || undefined
                        }
                        className={`${fieldClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? (
                          <EyeOff aria-hidden="true" className="size-4" />
                        ) : (
                          <Eye aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    </div>
                  </FieldShell>
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    {password.length >= 8 ? (
                      <Check aria-hidden="true" className="size-4 text-teal-deep" />
                    ) : null}
                    {password.length >= 8
                      ? "Minimum password length met."
                      : "Use 8 or more characters for your account password."}
                  </p>
                </div>
              </fieldset>

              <div className="mt-8">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <Checkbox
                    id="claim-consent"
                    checked={consent}
                    onCheckedChange={(value) => setConsent(value === true)}
                    aria-invalid={errors["consent"] ? true : undefined}
                    aria-describedby={errors["consent"] ? "claim-consent-error" : undefined}
                    className="mt-1 size-5 border-input"
                  />
                  <Label
                    htmlFor="claim-consent"
                    className="text-[0.95rem] font-normal leading-relaxed"
                  >
                    I agree that Fundora Recovery may store these details to open my client account
                    and contact me about my claim. I have read the{" "}
                    <Link
                      to="/privacy"
                      className="font-semibold text-teal-deep underline underline-offset-4"
                    >
                      Privacy notice
                    </Link>
                    .
                  </Label>
                </div>
                {errors["consent"] ? (
                  <p
                    id="claim-consent-error"
                    role="alert"
                    className="mt-2 text-sm font-medium text-destructive"
                  >
                    {errors["consent"]}
                  </p>
                ) : null}
              </div>

              <InlineError message={failure} />

              <Button
                type="submit"
                variant="cta"
                size="xl"
                disabled={busy}
                className="mt-8 w-full sm:w-auto"
              >
                {busy ? "Opening your account…" : "Start your claim"}
              </Button>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Lock aria-hidden="true" className="size-4 shrink-0 text-teal-deep" />
                Opening an account is free, private, and does not commit you to anything.
              </p>

              <div className="my-7 flex items-center gap-3 text-sm text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or{" "}
                <span className="h-px flex-1 bg-border" />
              </div>
              <GoogleButton
                label="Sign up with Google"
                onSignedIn={() => void navigate({ to: "/portal", replace: true })}
                onError={(message) => setFailure(message)}
              />
              <p className="mt-6 text-[0.95rem] text-muted-foreground">
                Already have an account?{" "}
                <Link
                  to="/auth"
                  className="font-semibold text-teal-deep underline underline-offset-4"
                >
                  Client sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
