import { CURRENCIES } from "./claim-schema";

export type CurrencyCode = (typeof CURRENCIES)[number];

export interface ServiceFeeEntry {
  id: string;
  operation: "add" | "minus";
  amount: number;
  currency: CurrencyCode;
  description: string;
  created_at: string;
  balance_after: number;
}

export interface ServiceFeeState {
  balance: number;
  currency: CurrencyCode;
  updated_at: string | null;
  entries: ServiceFeeEntry[];
}

export const EMPTY_SERVICE_FEE: ServiceFeeState = {
  balance: 0,
  currency: "USD",
  updated_at: null,
  entries: [],
};

export function parseServiceFee(raw: unknown): ServiceFeeState {
  if (!raw || typeof raw !== "object") return EMPTY_SERVICE_FEE;
  const obj = raw as Record<string, unknown>;
  const balance = typeof obj["balance"] === "number" && Number.isFinite(obj["balance"]) && obj["balance"] >= 0
    ? Math.round(obj["balance"] * 100) / 100
    : 0;
  const currency = typeof obj["currency"] === "string" && (CURRENCIES as readonly string[]).includes(obj["currency"])
    ? (obj["currency"] as CurrencyCode)
    : "USD";
  const updated_at = typeof obj["updated_at"] === "string" ? obj["updated_at"] : null;
  const entries = Array.isArray(obj["entries"])
    ? (obj["entries"].filter((e) => e && typeof e === "object") as ServiceFeeEntry[])
    : [];
  return { balance, currency, updated_at, entries };
}

export function applyServiceFeeAdjustment(
  current: ServiceFeeState,
  input: {
    operation: "add" | "minus";
    amount: number;
    currency: CurrencyCode;
    description: string;
    now?: string;
    id?: string;
  },
): ServiceFeeState {
  const cleanAmount = Math.round(Math.max(0, input.amount) * 100) / 100;
  const rawNext =
    input.operation === "add" ? current.balance + cleanAmount : Math.max(0, current.balance - cleanAmount);
  const nextBalance = Math.round(rawNext * 100) / 100;
  const timestamp = input.now ?? new Date().toISOString();
  const entry: ServiceFeeEntry = {
    id: input.id ?? crypto.randomUUID(),
    operation: input.operation,
    amount: cleanAmount,
    currency: input.currency,
    description: input.description.trim() || "Fee for services",
    created_at: timestamp,
    balance_after: nextBalance,
  };
  return {
    balance: nextBalance,
    currency: input.currency,
    updated_at: timestamp,
    entries: [entry, ...current.entries].slice(0, 50),
  };
}
