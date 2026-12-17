import assert from "node:assert/strict";
import { combine, type Pay } from "../lib/revenue";
import { toPayments as commasPayments } from "../lib/commas";
import { toPayments as stripePayments } from "../lib/stripe";

const now = new Date("2026-12-16T17:00:00Z");
const at = (iso: string) => Math.floor(Date.parse(iso) / 1000);

// Commas transactions → payments: dollars, refunds taken off, name falls back to the email.
const commas = commasPayments([
  { id: 1, transaction_date: "2026-12-09T00:22:20.000000Z", amount: 1, fan: { name: "John doe", email: "j@x.co" }, product: { title: "Studio Access" }, refunds: [] },
  { id: 2, transaction_date: "2026-12-10T15:00:00.000000Z", amount: "750.00", fan: { name: " ", email: "amy@x.co" }, service: { title: "Coaching" }, refunds: [{ amount: "250.00" }] },
  { id: 3, transaction_date: "not a date", amount: 50 },
]);
assert.equal(commas.length, 2);
assert.deepEqual(commas[0], { id: "commas-1", source: "commas", amount: 1, created: at("2026-12-09T00:22:20Z"), who: "John doe", what: "Studio Access", email: "j@x.co" });
assert.equal(commas[1].amount, 500);
assert.equal(commas[1].who, "amy@x.co");
assert.equal(commas[1].what, "Coaching");

// Stripe charges → payments: cents to dollars, failed ones dropped.
const stripe = stripePayments([
  { id: "ch_1", amount: 30000, amount_refunded: 0, created: at("2026-12-02T12:00:00Z"), currency: "usd", paid: true, status: "succeeded", description: "Monthly coaching", billing_details: { name: "Sam" } },
  { id: "ch_2", amount: 8000, amount_refunded: 0, created: at("2026-12-03T12:00:00Z"), currency: "usd", paid: false, status: "failed", description: null },
  { id: "ch_3", amount: 45000, amount_refunded: 5000, created: at("2026-11-20T12:00:00Z"), currency: "usd", paid: true, status: "succeeded", description: null },
]);
assert.equal(stripe.length, 2);
assert.equal(stripe[1].amount, 400);

// Together: one total per month with the split, newest payments first.
const all: Pay[] = [...stripe, ...commas];
const r = combine(all, now);
assert.equal(r.months.length, 6);
assert.equal(r.months[5].month, "2026-12");
assert.equal(r.months[5].label, "Dec");
assert.equal(r.thisMonth, 801);
assert.equal(r.months[5].stripe, 300);
assert.equal(r.months[5].commas, 501);
assert.equal(r.count, 3);
assert.equal(r.lastMonth, 400);
assert.equal(r.months[4].commas, 0);
assert.equal(r.last30, 1201);
assert.deepEqual(r.recent.map((p) => p.id), ["commas-2", "commas-1", "ch_1", "ch_3"]);

// A payment late on the 30th Eastern stays in that month (not pushed into the next by UTC).
const edge = combine([{ id: "x", source: "commas", amount: 10, created: at("2026-12-01T03:30:00Z"), who: "a", what: "b" }], now);
assert.equal(edge.months[4].total, 10);
assert.equal(edge.thisMonth, 0);

// Nothing connected: zeros, not a crash.
const empty = combine([], now);
assert.equal(empty.thisMonth, 0);
assert.equal(empty.recent.length, 0);

console.log("revenue tests passed");
