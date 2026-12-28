import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CircleCheck, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { NEVER_ASK } from "@/content/site";
import { SCAM_TYPES, consultationSchema, type ScamType } from "@/lib/contact-schema";
import { submitConsultation } from "@/lib/contact.functions";

type FieldName = "name" | "email" | "scamType" | "message" | "consent";
type FieldErrors = Partial<Record<FieldName, string>>;

const fieldClass = "h-12 border-input bg-background text-base md:text-base";

export function ContactForm({ initialScamType }: { initialScamType?: ScamType | undefined }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [scamType, setScamType] = useState<ScamType | "">(initialScamType ?? "");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = useServerFn(submitConsultation);
  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: (result) => {
      if (result.ok) setSent(true);
      else setFailed(true);
    },
    onError: () => setFailed(true),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailed(false);
    const parsed = consultationSchema.safeParse({ name, email, scamType, message, consent, website });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          (key === "name" || key === "email" || key === "scamType" || key === "message" || key === "consent") &&
          !next[key]
        ) {
          next[key] = issue.message;
        }
      }
      setErrors(next);
      const first = (["name", "email", "scamType", "message", "consent"] as const).find((k) => next[k]);
      if (first) document.getElementById(`contact-${first}`)?.focus();
      return;
    }
    setErrors({});
    mutation.mutate({ data: { name, email, scamType: parsed.data.scamType, message, consent, website } });
  }

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border bg-card p-8 shadow-soft">
        <CircleCheck aria-hidden="true" className="size-10 text-teal-deep" />
        <h2 className="mt-4 text-2xl font-semibold">Your request has been received.</h2>
        <p className="mt-3 text-muted-foreground">
          Thank you for telling us what happened. We will reply to the email address you gave. In the meantime,
          the steps under “Act now” on our home page are free and worth taking today.
        </p>
        <p className="mt-3 font-medium">
          We will never ask for passwords, PINs, one-time codes, card numbers, seed phrases or remote access.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
      <div
        role="note"
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-teal-wash p-4 text-[0.95rem]"
      >
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
        <p>
          <strong>Please do not include:</strong> {NEVER_ASK.join(", ")}. We never need them.
        </p>
      </div>

      {initialScamType ? (
        <p className="mt-4 text-sm text-muted-foreground">
          We’ve selected <strong className="text-foreground">{initialScamType}</strong> below. You can change it if
          another option fits better.
        </p>
      ) : null}

      <div className="mt-7 space-y-6">
        <Field id="contact-name" label="Your name" error={errors.name}>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            className={fieldClass}
          />
        </Field>

        <Field id="contact-email" label="Email address" error={errors.email}>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={255}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            className={fieldClass}
          />
        </Field>

        <Field id="contact-scamType" label="What kind of scam was it?" error={errors.scamType}>
          <Select value={scamType} onValueChange={(value) => setScamType(value as ScamType)}>
            <SelectTrigger
              id="contact-scamType"
              aria-invalid={errors.scamType ? true : undefined}
              aria-describedby={errors.scamType ? "contact-scamType-error" : undefined}
              className={`${fieldClass} w-full`}
            >
              <SelectValue placeholder="Choose the closest option" />
            </SelectTrigger>
            <SelectContent>
              {SCAM_TYPES.map((type) => (
                <SelectItem key={type} value={type} className="py-2.5 text-base">
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          id="contact-message"
          label="Briefly, what happened?"
          hint="A few sentences is enough: roughly when, how you paid, and about how much."
          error={errors.message}
        >
          <Textarea
            id="contact-message"
            name="message"
            rows={5}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={`contact-message-hint${errors.message ? " contact-message-error" : ""}`}
            className="border-input bg-background text-base md:text-base"
          />
        </Field>

        {/* Hidden from people; left empty by them. */}
        <div aria-hidden="true" className="hidden">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <Checkbox
              id="contact-consent"
              checked={consent}
              onCheckedChange={(value) => setConsent(value === true)}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? "contact-consent-error" : undefined}
              className="mt-1 size-5 border-input"
            />
            <Label htmlFor="contact-consent" className="text-[0.95rem] font-normal leading-relaxed">
              I agree that Fundora Recovery may store the details in this form and use them only to reply to my
              request. I have read the{" "}
              <Link to="/privacy" className="font-semibold text-teal-deep underline underline-offset-4">
                Privacy notice
              </Link>
              .
            </Label>
          </div>
          <ErrorText id="contact-consent-error" message={errors.consent} />
        </div>
      </div>

      {failed ? (
        <p role="alert" className="mt-6 rounded-lg border border-destructive p-4 font-medium text-destructive">
          Sorry, your request could not be sent. Nothing was lost on your side — please try again.
        </p>
      ) : null}

      <Button type="submit" variant="cta" size="xl" disabled={mutation.isPending} className="mt-8 w-full sm:w-auto">
        {mutation.isPending ? "Sending…" : "Request a Consultation"}
      </Button>
      <p className="mt-4 text-sm text-muted-foreground">
        Sending this form does not commit you to anything.
      </p>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={id} className="text-base font-semibold">
        {label}
      </Label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <div className="mt-2">{children}</div>
      <ErrorText id={`${id}-error`} message={error} />
    </div>
  );
}

function ErrorText({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-sm font-medium text-destructive">
      {message}
    </p>
  );
}
