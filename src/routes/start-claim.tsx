import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, KeyRound, Lock, MailCheck, ShieldAlert, UserCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { GoogleButton } from "@/components/portal/GoogleButton";
import { CountryField } from "@/components/portal/CountryField";
import { FieldShell, TextField, fieldClass, fieldErrors } from "@/components/portal/fields";
import { InlineError } from "@/components/portal/ui";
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
      "Create your client profile",
      "Set up your private Fundora Recovery client profile with a 6-digit security PIN. Backed by a 91% recovery success rate across eligible cases.",
    ),
  component: StartClaim,
});

const ORDER = [
  "firstName",
  "lastName",
  "country",
  "email",
  "phone",
  "password",
  "profilePin",
  "consent",
] as const;

const ONBOARDING_STEPS = [
  {
    title: "Personal & contact details",
    body: "Share your name, country, email, and phone so our team can reach you.",
  },
  {
    title: "6-digit Profile Security PIN",
    body: "Choose a personal 6-digit PIN required to unlock your profile after sign-in.",
  },
  {
    title: "Email confirmation",
    body: "Confirm your inbox link to verify your contact address.",
  },
  {
    title: "Administrator approval",
    body: "Every new profile is reviewed and approved by an administrator before portal access opens.",
  },
] as const;

function StartClaim() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [profilePin, setProfilePin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const values = { firstName, lastName, country, email, phone, password, profilePin, consent };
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
    const parsed = startClaimSchema.safeParse(values);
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
            profile_pin: parsed.data.profilePin,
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
    <div className="page-enter min-h-[calc(100vh-4rem)] bg-mist">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
          {/* Left onboarding rail — distinct from the homepage */}
          <aside className="surface-navy hero-backdrop rounded-3xl p-6 shadow-soft sm:p-8 lg:sticky lg:top-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              Client Onboarding · Profile Setup
            </p>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
              Create your private recovery profile
            </h1>
            <p className="mt-4 text-[0.98rem] leading-relaxed text-on-navy-muted">
              This secure portal is separate from our public pages. Set up your profile once, protect
              it with a personal 6-digit PIN, and track your case privately. {RECOVERY_DISCLAIMER}
            </p>

            <ol className="mt-8 space-y-5 border-t border-navy-line pt-6">
              {ONBOARDING_STEPS.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3.5">
                  <span className="grid size-7 shrink-0 place-content-center rounded-full bg-teal/20 font-display text-sm font-bold text-teal">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-on-navy">{step.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-on-navy-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div
              role="note"
              className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-navy-line bg-on-navy/5 p-4 text-sm text-on-navy-muted"
            >
              <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-teal" />
              <p>
                <strong className="text-on-navy">We never ask for:</strong> {NEVER_ASK.join(", ")}.
                The password and 6-digit PIN on this page are created by you exclusively for this
                client portal.
              </p>
            </div>
          </aside>

          {/* Right profile creation form */}
          <div>
            {sentTo ? (
              <div role="status" className="rounded-3xl border bg-card p-8 shadow-soft">
                <MailCheck aria-hidden="true" className="size-10 text-teal-deep" />
                <h2 className="mt-4 text-2xl font-semibold">Check your email to confirm</h2>
                <p className="mt-3 text-muted-foreground">
                  We have sent a confirmation link to{" "}
                  <strong className="text-foreground">{sentTo}</strong>. Open it to confirm your
                  email address. Once an administrator approves your registration, you can sign in
                  and enter your 6-digit PIN to access your client profile.
                </p>
                <div className="mt-5 flex items-start gap-3 rounded-xl bg-teal-wash p-4 text-sm">
                  <UserCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-teal-deep" />
                  <p>
                    Keep your <strong>6-digit Profile PIN</strong> safe—you will be asked for it
                    after signing in to unlock your profile.
                  </p>
                </div>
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
                className="rounded-3xl border bg-card p-6 shadow-soft sm:p-8"
              >
                <div className="mb-6 border-b pb-6">
                  <h2 className="text-2xl font-semibold">Profile registration</h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    All fields are required. You will confirm your email and wait for admin approval
                    before entering your profile.
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">Profile setup</span>
                    <span className="text-muted-foreground">
                      {complete} of {ORDER.length} details complete
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Profile details completed"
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

                <fieldset>
                  <legend className="font-display text-xl font-semibold">1. Identity</legend>
                  <div className="mt-5 space-y-5">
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

                <fieldset className="mt-9 border-t pt-7">
                  <legend className="sr-only">2. Contact details</legend>
                  <p aria-hidden="true" className="font-display text-xl font-semibold">
                    2. Contact details
                  </p>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <TextField
                      id="claim-email"
                      label="Email address"
                      hint="Confirmation link sent here."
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
                      hint="Include country code, e.g. +1."
                      type="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      error={errors["phone"]}
                    />
                  </div>
                </fieldset>

                <fieldset className="mt-9 border-t pt-7">
                  <legend className="sr-only">3. Account &amp; Profile Security</legend>
                  <p aria-hidden="true" className="font-display text-xl font-semibold">
                    3. Account &amp; Profile Security
                  </p>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2">
                    <div>
                      <FieldShell
                        id="claim-password"
                        label="Create a password"
                        hint="At least 8 characters. Never reuse a bank password."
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
                      <p className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
                        {password.length >= 8 ? (
                          <Check aria-hidden="true" className="size-3.5 text-teal-deep" />
                        ) : null}
                        {password.length >= 8 ? "Minimum 8 characters met." : "Use 8 or more characters."}
                      </p>
                    </div>

                    <div>
                      <FieldShell
                        id="claim-profilePin"
                        label="6-digit Profile PIN"
                        hint="Required after sign-in to unlock your profile."
                        error={errors["profilePin"]}
                      >
                        <div className="relative">
                          <Input
                            id="claim-profilePin"
                            type={showPin ? "text" : "password"}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            autoComplete="off"
                            maxLength={6}
                            placeholder="••••••"
                            value={profilePin}
                            onChange={(e) =>
                              setProfilePin(e.target.value.replace(/\D/g, "").slice(0, 6))
                            }
                            aria-invalid={errors["profilePin"] ? true : undefined}
                            aria-describedby={
                              [
                                "claim-profilePin-hint",
                                errors["profilePin"] ? "claim-profilePin-error" : "",
                              ]
                                .filter(Boolean)
                                .join(" ") || undefined
                            }
                            className={`${fieldClass} pr-12 font-mono tracking-[0.25em]`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPin((prev) => !prev)}
                            aria-label={showPin ? "Hide 6-digit PIN" : "Show 6-digit PIN"}
                            aria-pressed={showPin}
                            className="absolute inset-y-0 right-0 flex items-center px-3.5 text-muted-foreground hover:text-foreground"
                          >
                            {showPin ? (
                              <EyeOff aria-hidden="true" className="size-4" />
                            ) : (
                              <Eye aria-hidden="true" className="size-4" />
                            )}
                          </button>
                        </div>
                      </FieldShell>
                      <p className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground">
                        {/^\d{6}$/.test(profilePin) ? (
                          <Check aria-hidden="true" className="size-3.5 text-teal-deep" />
                        ) : (
                          <KeyRound aria-hidden="true" className="size-3.5 text-muted-foreground" />
                        )}
                        {/^\d{6}$/.test(profilePin)
                          ? "6-digit PIN ready."
                          : "Enter exactly 6 numbers (0–9)."}
                      </p>
                    </div>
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
                      I agree that Fundora Recovery may store these details to open my client
                      account and contact me about my claim. I have read the{" "}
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
                  {busy ? "Creating your profile…" : "Create my recovery profile"}
                </Button>
                <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock aria-hidden="true" className="size-4 shrink-0 text-teal-deep" />
                  Opening a profile is free, private, and does not commit you to anything.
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
    </div>
  );
}
