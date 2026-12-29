import { useServerFn } from "@tanstack/react-start";
import { Minus, Plus, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Badge, Card, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdmin, useAdminAction } from "@/hooks/use-admin";
import type { UserRow } from "@/lib/admin-types";
import { adminAdjustServiceFee } from "@/lib/admin.functions";
import { CURRENCIES } from "@/lib/claim-schema";
import { formatDateTime, formatMoney } from "@/lib/portal-data";
import { EMPTY_SERVICE_FEE, type CurrencyCode, type ServiceFeeState } from "@/lib/service-fee";

export function ServiceFeeCard({
  users,
  fixedUserId,
  initialFee,
}: {
  users?: UserRow[] | undefined;
  fixedUserId?: string | undefined;
  initialFee?: ServiceFeeState | undefined;
}) {
  const { isSample } = useAdmin();
  const adjust = useServerFn(adminAdjustServiceFee);
  const { run, busy } = useAdminAction();

  const [selectedUserId, setSelectedUserId] = useState(fixedUserId ?? "");
  const [operation, setOperation] = useState<"add" | "minus">("add");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>(initialFee?.currency ?? "USD");
  const [description, setDescription] = useState("Fee for services");

  const activeUserId = fixedUserId ?? selectedUserId;
  const matchedUser = users?.find((u) => u.id === activeUserId);
  const fee = matchedUser?.service_fee ?? initialFee ?? EMPTY_SERVICE_FEE;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeUserId) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const done = await run(
      () =>
        adjust({
          data: {
            userId: activeUserId,
            operation,
            amount: numericAmount,
            currency,
            description: description.trim() || "Fee for services",
          },
        }),
      operation === "add"
        ? "Service fee added to client profile."
        : "Service fee deducted from client profile.",
    );
    if (done) {
      setAmount("");
    }
  }

  return (
    <Card
      title="Fee for services"
      description="Add or deduct service fees for a client. Changes reflect immediately in the client's Payments page."
    >
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          {!fixedUserId ? (
            <div className="lg:col-span-3">
              <Label htmlFor="service-fee-user" className="font-semibold">
                Client
              </Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger id="service-fee-user" className={`${inputClass} mt-2 w-full`}>
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  {(users ?? []).map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className={fixedUserId ? "lg:col-span-3" : "lg:col-span-2"}>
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

          <div className="lg:col-span-2">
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

          <div className="lg:col-span-2">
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

          <div className={fixedUserId ? "lg:col-span-3" : "lg:col-span-2"}>
            <Label htmlFor="service-fee-desc" className="font-semibold">
              Description
            </Label>
            <Input
              id="service-fee-desc"
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} mt-2`}
            />
          </div>

          <div className={fixedUserId ? "lg:col-span-2" : "lg:col-span-1"}>
            <Button
              type="submit"
              variant="cta"
              className="h-11 w-full"
              disabled={isSample || busy || !activeUserId}
            >
              Apply
            </Button>
          </div>
        </form>

        {activeUserId ? (
          <div className="rounded-xl border bg-mist/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-content-center rounded-lg bg-teal-wash text-teal-deep">
                  <Wallet aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-sm text-muted-foreground">Current Fee for services balance</p>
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
                {fee.entries.slice(0, 5).map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <span className="font-medium">{entry.description}</span>
                      <span className="ml-2 text-muted-foreground">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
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
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
