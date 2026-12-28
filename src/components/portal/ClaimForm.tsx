import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { NEVER_ASK } from "@/content/site";
import { usePortal } from "@/hooks/use-portal";
import { CURRENCIES, claimDetailsSchema } from "@/lib/claim-schema";
import { SCAM_TYPES, type ScamType } from "@/lib/contact-schema";
import { submitClaim } from "@/lib/portal.functions";

import { FieldShell, TextField, fieldClass, fieldErrors } from "./fields";
import { InlineError } from "./ui";

/** The client's own account of what happened. Sent once; the team takes it from there. */
export function ClaimForm() {
  const { refresh } = usePortal();
  const [scamType, setScamType] = useState<ScamType | "">("");
  const [incidentDate, setIncidentDate] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("USD");
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  const submit = useServerFn(submitClaim);
  const mutation = useMutation({
    mutationFn: submit,
    onSuccess: async (result) => {
      if (!result.ok) {
        setFailure("Your claim could not be submitted. Nothing was lost on your side — please try again.");
        return;
      }
      await refresh();
      toast.success(`Claim submitted. Your reference is ${result.reference}.`);
    },
    onError: () =>
      setFailure("Your claim could not be submitted. Nothing was lost on your side — please try again."),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const parsed = claimDetailsSchema.safeParse({
      scamType,
      incidentDate,
      amountLost: amount.trim() === "" ? Number.NaN : Number(amount),
      currency,
      summary,
    });
    if (!parsed.success) {
      const next = fieldErrors(parsed.error.issues);
      setErrors(next);
      const first = ["scamType", "incidentDate", "amountLost", "currency", "summary"].find((k) => next[k]);
      if (first) document.getElementById(`claim-${first}`)?.focus();
      return;
    }
    setErrors({});
    mutation.mutate({ data: parsed.data });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div
        role="note"
        className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-teal-wash p-4 text-[0.95rem]"
      >
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 text-teal-deep" />
        <p>
          <strong>Please do not include:</strong> {NEVER_ASK.join(", ")}. We never need them.
        </p>
      </div>

      <div className="mt-7 space-y-6">
        <FieldShell id="claim-scamType" label="What kind of scam was it?" error={errors["scamType"]}>
          <Select value={scamType} onValueChange={(value) => setScamType(value as ScamType)}>
            <SelectTrigger
              id="claim-scamType"
              aria-invalid={errors["scamType"] ? true : undefined}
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
        </FieldShell>

        <TextField
          id="claim-incidentDate"
          label="Roughly when did it happen?"
          hint="If it happened over time, use the date of the last payment."
          type="date"
          value={incidentDate}
          onChange={(e) => setIncidentDate(e.target.value)}
          error={errors["incidentDate"]}
        />

        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_10rem]">
          <TextField
            id="claim-amountLost"
            label="Approximate amount lost"
            hint="A rough figure is fine. Numbers only."
            inputMode="decimal"
            maxLength={15}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors["amountLost"]}
          />
          <FieldShell id="claim-currency" label="Currency" hint="Choose one." error={errors["currency"]}>
            <Select value={currency} onValueChange={(value) => setCurrency(value as (typeof CURRENCIES)[number])}>
              <SelectTrigger id="claim-currency" className={`${fieldClass} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((code) => (
                  <SelectItem key={code} value={code} className="py-2.5 text-base">
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FieldShell>
        </div>

        <FieldShell
          id="claim-summary"
          label="Briefly, what happened?"
          hint="A few sentences: how you were contacted, how you paid, and who you have already told."
          error={errors["summary"]}
        >
          <Textarea
            id="claim-summary"
            rows={6}
            maxLength={2000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            aria-invalid={errors["summary"] ? true : undefined}
            aria-describedby={`claim-summary-hint${errors["summary"] ? " claim-summary-error" : ""}`}
            className="border-input bg-background text-base md:text-base"
          />
        </FieldShell>
      </div>

      <InlineError message={failure} />

      <Button type="submit" variant="cta" size="xl" disabled={mutation.isPending} className="mt-8 w-full sm:w-auto">
        {mutation.isPending ? "Submitting…" : "Submit my claim"}
      </Button>
      <p className="mt-4 text-sm text-muted-foreground">
        Submitting a claim does not commit you to paying anything. Fees are agreed in writing first. Recovery is
        never guaranteed.
      </p>
    </form>
  );
}
