import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Globe, Mail, Minus, Plus, UserCheck, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Badge, Card, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdmin, useAdminAction } from "@/hooks/use-admin";
import { USER_STATUS_LABELS, type UserRow } from "@/lib/admin-types";
import { adminAdjustServiceFee } from "@/lib/admin.functions";
import { CURRENCIES } from "@/lib/claim-schema";
import { formatDateTime, formatMoney } from "@/lib/portal-data";
import { EMPTY_SERVICE_FEE, type CurrencyCode, type ServiceFeeState } from "@/lib/service-fee";

export function ServiceFeeCard({
  users,
  fixedUserId,
  initialFee,
  fixedUserSummary,
}: {
  users?: UserRow[] | undefined;
  fixedUserId?: string | undefined;
  initialFee?: ServiceFeeState | undefined;
  fixedUserSummary?: {
    name: string;
    email: string;
    country: string;
    status: UserRow["status"];
  } | undefined;
}) {
  const { isSample } = useAdmin();
  const queryClient = useQueryClient();
  const adjust = useServerFn(adminAdjustServiceFee);
  const { run, busy } = useAdminAction();

  const [selectedUserId, setSelectedUserId] = useState(fixedUserId ?? "");
  const [operation, setOperation] = useState<"add" | "minus">("add");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>(initialFee?.currency ?? "USD");
  const [description, setDescription] = useState("Fee for services");
  const [liveFee, setLiveFee] = useState<ServiceFeeState | null>(null);

  const activeUserId = fixedUserId ?? selectedUserId;
  const matchedUser = users?.find((u) => u.id === activeUserId);
  const fee = liveFee ?? matchedUser?.service_fee ?? initialFee ?? EMPTY_SERVICE_FEE;

  const clientDetails = matchedUser
    ? {
        name: matchedUser.full_name || "Name not given",
        email: matchedUser.email,
        country: matchedUser.country || "Not provided",
        status: matchedUser.status,
      }
    : fixedUserSummary;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeUserId) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    let updatedFee: ServiceFeeState | null = null;
    const done = await run(
      async () => {
        const res = await adjust({
          data: {
            userId: activeUserId,
            operation,
            amount: numericAmount,
            currency,
            description: description.trim() || "Fee for services",
          },
        });
        updatedFee = res.service_fee;
        return res;
      },
      operation === "add"
        ? "Service fee added to client profile."
        : "Service fee deducted from client profile.",
    );
    if (done) {
      if (updatedFee) setLiveFee(updatedFee);
      setAmount("");
      await queryClient.invalidateQueries();
    }
  }

  return (
    <Card
      title="Fee for services"
      description="Add or deduct service fees for a client. Updates sync live with the client's profile and Payments page."
    >
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            {!fixedUserId ? (
              <div className="sm:col-span-2 lg:col-span-5">
                <Label htmlFor="service-fee-user" className="font-semibold">
                  Client
                </Label>
                <Select
                  value={selectedUserId}
                  onValueChange={(value) => {
                    setSelectedUserId(value);
                    setLiveFee(null);
                  }}
                >
                  <SelectTrigger id="service-fee-user" className={`${inputClass} mt-2 w-full`}>
                    <SelectValue placeholder="Choose a client" />
                  </SelectTrigger>
                  <SelectContent>
                    {(users ?? []).map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name || user.email} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className={fixedUserId ? "lg:col-span-4" : "lg:col-span-3"}>
              <Label className="font-semibold">Adjustment</Label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={operation === "add" ? "cta" : "outline"}
                  className="h-11"
                  onClick={() => setOperation("add")}
                >
                  <Plus aria-hidden="true" className="size-4" /> Add
                </Button>
                <Button
                  type="button"
                  variant={operation === "minus" ? "destructive" : "outline"}
                  className="h-11"
                  onClick={() => setOperation("minus")}
                >
                  <Minus aria-hidden="true" className="size-4" /> Minus
                </Button>
              </div>
            </div>

            <div className={fixedUserId ? "lg:col-span-4" : "lg:col-span-2"}>
              <Label htmlFor="service-fee-amount" className="font-semibold">
                Amount
              </Label>
              <Input
                id="service-fee-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                placeholder="150.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`${inputClass} mt-2`}
              />
            </div>

            <div className={fixedUserId ? "lg:col-span-4" : "lg:col-span-2"}>
              <Label htmlFor="service-fee-currency" className="font-semibold">
                Currency
              </Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
                <SelectTrigger id="service-fee-currency" className={`${inputClass} mt-2 w-full`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((code) => (
                    <SelectItem key={code} value={code}>
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Dedicated wide row so Description is never clipped */}
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div>
              <Label htmlFor="service-fee-desc" className="font-semibold">
                Description
              </Label>
              <Input
                id="service-fee-desc"
                maxLength={200}
                placeholder="Fee for services"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`${inputClass} mt-2 w-full`}
              />
            </div>
            <Button
              type="submit"
              variant="cta"
              className="h-11 px-6"
              disabled={isSample || busy || !activeUserId}
            >
              {busy ? "Applying…" : "Apply fee"}
            </Button>
          </div>
        </form>

        {activeUserId ? (
          <div className="rounded-xl border bg-mist/60 p-5">
            {/* Inline client details */}
            {clientDetails ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4 text-sm">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <UserCheck aria-hidden="true" className="size-4 text-teal-deep" />
                    {clientDetails.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Mail aria-hidden="true" className="size-4" />
                    {clientDetails.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Globe aria-hidden="true" className="size-4" />
                    {clientDetails.country}
                  </span>
                </div>
                <Badge tone={clientDetails.status === "active" ? "good" : clientDetails.status === "suspended" ? "bad" : "warn"}>
                  {USER_STATUS_LABELS[clientDetails.status]}
                </Badge>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-content-center rounded-xl bg-teal-wash text-teal-deep">
                  <Wallet aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-sm text-muted-foreground">Live Fee for services balance</p>
                  <p className="font-display text-2xl font-bold">
                    {formatMoney(fee.balance, fee.currency)}
                  </p>
                </div>
              </div>
              <Badge tone={fee.balance > 0 ? "warn" : "good"}>
                {fee.balance > 0 ? "Due in client profile" : "Settled ($0.00)"}
              </Badge>
            </div>

            {fee.entries.length > 0 ? (
              <ul className="mt-4 divide-y border-t pt-3 text-sm">
                {fee.entries.slice(0, 8).map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <span className="font-medium text-foreground">{entry.description}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span
                        className={
                          entry.operation === "add"
                            ? "font-semibold text-foreground"
                            : "font-semibold text-teal-deep"
                        }
                      >
                        {entry.operation === "add" ? "+" : "−"}
                        {formatMoney(entry.amount, entry.currency)}
                      </span>
                      <span className="ml-3 text-xs text-muted-foreground">
                        Bal: {formatMoney(entry.balance_after, entry.currency)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                No service fee adjustments recorded for this client yet.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
