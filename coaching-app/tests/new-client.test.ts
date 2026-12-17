import assert from "node:assert/strict";
import { endAfterMonths, parseNewClient, paymentLines, termsOf, workedOutEnd, type NewClientInput } from "../lib/new-client";

const today = "2026-12-17";
const base: NewClientInput = { name: "  Sam   Patel ", email: "Sam@X.co", phone: "", kind: "package", start: "2026-12-21", length: "6", unit: "months", end: "", pay: "full_direct", price: "", down: "", downDue: "", payments: "", firstDue: "", note: "" };

assert.equal(endAfterMonths("2026-12-21", 6), "2027-06-20");
assert.equal(endAfterMonths("2026-08-31", 6), "2027-02-27"); // Feb has no 31st
assert.equal(workedOutEnd("2026-12-21", "12", "weeks"), "2027-03-14");
assert.equal(workedOutEnd("2026-12-21", "", "weeks"), "");

// 6 months, paid in full.
const full = parseNewClient(base, today).client!;
assert.deepEqual([full.full_name, full.email, full.billing, full.start_date, full.end_date, full.coaching_weeks, full.pay_method, full.price_total, full.plan_total], ["Sam Patel", "sam@x.co", "package", "2026-12-21", "2027-06-20", 26, "direct", null, null]);
assert.equal(parseNewClient({ ...base, pay: "full_financed", price: "$2,500" }, today).client!.pay_method, "financed");
assert.equal(parseNewClient({ ...base, pay: "full_financed", price: "$2,500" }, today).client!.price_total, 2500);

// 6 months of coaching on a 12-month in-house plan.
const plan = parseNewClient({ ...base, pay: "plan", price: "3000", payments: "12", firstDue: "2027-01-01" }, today).client!;
assert.deepEqual([plan.plan_total, plan.plan_payments, plan.plan_first_due, plan.plan_down, plan.pay_method], [3000, 12, "2027-01-01", null, null]);
const lines = paymentLines(plan);
assert.equal(lines.length, 12);
assert.deepEqual(lines[11], { label: "Payment 12 of 12", amount: 250, due: "2027-12-01" }); // six months after coaching ends
assert.equal(termsOf(plan).plan!.payments, 12);

// Money down, then the rest monthly. The money down is due today unless another date is given.
const dep = parseNewClient({ ...base, pay: "deposit_plan", price: "3000", down: "600", payments: "8", firstDue: "2027-01-15" }, today).client!;
assert.deepEqual([dep.plan_down, dep.plan_down_due], [600, "2026-12-17"]);
assert.deepEqual(paymentLines(dep).slice(0, 2), [{ label: "Money down", amount: 600, due: "2026-12-17" }, { label: "Payment 1 of 8", amount: 300, due: "2027-01-15" }]);

// Monthly: no length, no plan.
const monthly = parseNewClient({ ...base, kind: "monthly", length: "", pay: "plan" }, today).client!;
assert.deepEqual([monthly.billing, monthly.end_date, monthly.coaching_weeks, monthly.plan_total], ["monthly", null, null, null]);

// A typed-over end date wins.
assert.equal(parseNewClient({ ...base, end: "2027-07-04" }, today).client!.end_date, "2027-07-04");
assert.equal(parseNewClient({ ...base, end: "2027-07-04" }, today).client!.coaching_weeks, 28);

// What gets caught.
const bad = (patch: Partial<NewClientInput>) => Object.keys(parseNewClient({ ...base, ...patch }, today).errors).sort().join();
assert.equal(bad({ name: "", email: "nope", start: "" }), "email,name,start");
assert.equal(bad({ length: "0" }), "length");
assert.equal(bad({ end: "2026-12-01" }), "end");
assert.equal(bad({ pay: "plan" }), "firstDue,payments,price");
assert.equal(bad({ pay: "plan", price: "3000", payments: "40", firstDue: "2027-01-01" }), "payments");
assert.equal(bad({ pay: "deposit_plan", price: "3000", down: "3000", payments: "6", firstDue: "2027-01-15" }), "down");
assert.equal(bad({ pay: "deposit_plan", price: "3000", down: "500", payments: "6", firstDue: "2026-12-01" }), "firstDue");
assert.equal(bad({ price: "abc" }), "price");

console.log("new client tests passed");
