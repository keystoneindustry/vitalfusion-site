/**
 * Payments from Commas (the checkout Tyler now sells coaching through; its API is still called FanBasis).
 * Read-only: GET /checkout-sessions/transactions with the key in env COMMAS_API_KEY (header x-api-key).
 * Without the key, revenue shows Stripe only.
 */
import type { Pay } from "./revenue";

const BASE = "https://www.fanbasis.com/public-api";

export function commasConfigured(): boolean {
  return Boolean(process.env.COMMAS_API_KEY);
}

export type CommasTransaction = {
  id: number | string;
  transaction_date: string;
  amount: number | string;
  fan?: { name?: string | null; email?: string | null } | null;
  product?: { title?: string | null } | null;
  service?: { title?: string | null } | null;
  refunds?: { amount?: number | string | null }[] | null;
};

/** Pure: Commas transactions as plain payments, in dollars, minus anything refunded. Exported for tests. */
export function toPayments(rows: CommasTransaction[]): Pay[] {
  const out: Pay[] = [];
  for (const t of rows) {
    const gross = Number(t.amount);
    const created = Math.floor(Date.parse(t.transaction_date) / 1000);
    if (!Number.isFinite(gross) || !Number.isFinite(created)) continue;
    const refunded = (t.refunds ?? []).reduce((n, r) => n + (Number(r?.amount) || 0), 0);
    out.push({
      id: `commas-${t.id}`,
      source: "commas",
      amount: Math.round((gross - refunded) * 100) / 100,
      created,
      who: t.fan?.name?.trim() || t.fan?.email || "Customer",
      what: t.product?.title || t.service?.title || "Payment",
      email: t.fan?.email?.toLowerCase() || null,
    });
  }
  return out;
}

/** Every Commas transaction (newest pages first, up to 2,000), or null when the key isn't set. Throws if Commas rejects it. */
export async function loadCommasPayments(): Promise<Pay[] | null> {
  const key = process.env.COMMAS_API_KEY;
  if (!key) return null;
  const rows: CommasTransaction[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${BASE}/checkout-sessions/transactions?page=${page}&per_page=100`, { headers: { "x-api-key": key, accept: "application/json" }, cache: "no-store" });
    if (!res.ok) throw new Error(`Commas ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const body = (await res.json()) as { data?: { transactions?: CommasTransaction[]; pagination?: { has_more?: boolean } } };
    const batch = body.data?.transactions ?? [];
    rows.push(...batch);
    if (!body.data?.pagination?.has_more || batch.length === 0) break;
  }
  return toPayments(rows);
}
