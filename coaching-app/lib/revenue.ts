/**
 * Revenue for the coach portal: Stripe (older and remaining payments) and Commas (new checkout) added together.
 * `combine` is pure; `loadAllRevenue` reads both and reports which ones answered.
 */
import { loadCommasPayments } from "./commas";
import { loadStripeCharges, toPayments as stripePayments } from "./stripe";

export type Source = "stripe" | "commas";
/** One payment, in dollars after refunds. `created` is Unix seconds. */
export type Pay = { id: string; source: Source; amount: number; created: number; who: string; what: string; email?: string | null };

export type Month = { month: string; label: string; total: number; stripe: number; commas: number; count: number };
export type RevenueAll = {
  months: Month[];
  thisMonth: number;
  lastMonth: number;
  last30: number;
  /** Payments this month. */
  count: number;
  recent: Pay[];
};
export type SourceState = "ok" | "off" | "error";
export type RevenueResult = { revenue: RevenueAll; stripe: SourceState; commas: SourceState; pays: Pay[] };

function monthKey(ts: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit" }).formatToParts(new Date(ts * 1000));
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Pure: sums payments by calendar month (Eastern), oldest month first, split by where they were paid. */
export function combine(pays: Pay[], now: Date, monthsBack = 6): RevenueAll {
  let [y, m] = monthKey(now.getTime() / 1000).split("-").map(Number);
  const keys: string[] = [];
  for (let i = 0; i < monthsBack; i++) {
    keys.unshift(`${y}-${String(m).padStart(2, "0")}`);
    if (--m === 0) {
      m = 12;
      y--;
    }
  }
  const months: Month[] = keys.map((k) => ({
    month: k,
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${k}-15T00:00:00Z`)),
    total: 0,
    stripe: 0,
    commas: 0,
    count: 0,
  }));
  const cutoff = now.getTime() / 1000 - 30 * 86400;
  let last30 = 0;
  for (const p of pays) {
    const row = months.find((x) => x.month === monthKey(p.created));
    if (row) {
      row[p.source] += p.amount;
      row.total += p.amount;
      if (p.amount > 0) row.count++;
    }
    if (p.created >= cutoff) last30 += p.amount;
  }
  for (const r of months) {
    r.total = round(r.total);
    r.stripe = round(r.stripe);
    r.commas = round(r.commas);
  }
  const last = months[months.length - 1];
  return {
    months,
    thisMonth: last?.total ?? 0,
    lastMonth: months[months.length - 2]?.total ?? 0,
    last30: round(last30),
    count: last?.count ?? 0,
    recent: [...pays].filter((p) => p.amount > 0).sort((a, b) => b.created - a.created).slice(0, 10),
  };
}

/** Both sources. One failing or missing never hides the other. */
export async function loadAllRevenue(now: Date = new Date()): Promise<RevenueResult> {
  const pays: Pay[] = [];
  let stripe: SourceState = "off";
  let commas: SourceState = "off";
  await Promise.all([
    loadStripeCharges(now)
      .then((c) => {
        if (c) {
          pays.push(...stripePayments(c));
          stripe = "ok";
        }
      })
      .catch((err) => {
        console.error("Stripe revenue failed", err);
        stripe = "error";
      }),
    loadCommasPayments()
      .then((p) => {
        if (p) {
          pays.push(...p);
          commas = "ok";
        }
      })
      .catch((err) => {
        console.error("Commas revenue failed", err);
        commas = "error";
      }),
  ]);
  return { revenue: combine(pays, now), stripe, commas, pays };
}

export function money(n: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
}
