import assert from "node:assert/strict";
import { buildRoster, instalments, pace, paidBy, type RosterInput } from "../lib/roster";
import type { Pay } from "../lib/revenue";

const today = "2026-12-16";
const at = (d: string) => Math.floor(Date.parse(`${d}T15:00:00Z`) / 1000);
const pay = (id: string, d: string, amount: number, who: string, email: string | null = null): Pay => ({ id, source: "stripe", amount, created: at(d), who, what: "Coaching", email });
const req = (o: Partial<RosterInput> & { id: string; full_name: string; email: string }): RosterInput => ({ phone: null, billing: "package", coaching_weeks: 12, start_date: "2026-11-02", end_date: "2027-01-24", plan_total: null, plan_payments: null, plan_first_due: null, signed_at: "2026-11-01T12:00:00Z", ...o });

// Matching: same email, or the same full name. A first name alone never matches.
assert.ok(paidBy(pay("a", today, 5, "Someone Else", "SAM@x.co"), { email: "sam@x.co", name: "Sam Patel" }));
assert.ok(paidBy(pay("a", today, 5, "sam  patel", "other@x.co"), { email: "sam@x.co", name: "Sam Patel" }));
assert.ok(!paidBy(pay("a", today, 5, "Sam", null), { email: "sam@x.co", name: "Sam" }));

// Payment plan: paid in order; late once the date passes, due within a week.
const plan = instalments({ total: 1200, payments: 4, firstDue: "2026-11-01" }, 300, today);
assert.deepEqual(plan.map((p) => p.state), ["paid", "late", "upcoming", "upcoming"]);
assert.equal(instalments({ total: 1200, payments: 4, firstDue: "2026-11-20" }, 599.5, today)[1].state, "paid"); // 50 cents short still counts
assert.equal(instalments({ total: 900, payments: 3, firstDue: "2026-10-20" }, 600, today)[2].state, "due"); // Dec 20

const signed: RosterInput[] = [
  req({ id: "1", full_name: "Sam Patel", email: "sam@x.co" }), // week 7 of 12
  req({ id: "2", full_name: "Avery Santos", email: "avery@x.co", start_date: "2026-10-05", end_date: "2026-12-27" }), // ends in 11 days
  req({ id: "3", full_name: "Old Client", email: "old@x.co", start_date: "2026-07-06", end_date: "2026-09-27" }),
  req({ id: "4", full_name: "Dennis Heinrich", email: "dennis@x.co", billing: "monthly", coaching_weeks: null, end_date: null, start_date: "2026-10-01" }),
  req({ id: "5", full_name: "Jordan Kim", email: "jordan@x.co", billing: "monthly", coaching_weeks: null, end_date: null, start_date: "2026-09-01" }),
  req({ id: "6", full_name: "Riley Novak", email: "riley@x.co", plan_total: 1200, plan_payments: 4, plan_first_due: "2026-11-02" }),
  req({ id: "7", full_name: "Sam Patel", email: "Sam@x.co", start_date: "2026-08-03", end_date: "2026-10-25" }), // his earlier package: replaced by id 1
  req({ id: "8", full_name: "New Person", email: "new@x.co", start_date: "2027-01-04", end_date: "2027-03-28" }),
];
const pays: Pay[] = [
  pay("p1", "2026-11-02", 1200, "Sam Patel", "sam@x.co"),
  pay("p0", "2026-08-03", 900, "Sam Patel", "sam@x.co"), // for the earlier package: not counted now
  pay("p2", "2026-12-01", 320, "Dennis Heinrich", "tyler@gmail.example"), // paid from another email: matched by name
  pay("p3", "2026-11-01", 320, "Dennis Heinrich", "tyler@gmail.example"),
  pay("p4", "2026-10-20", 320, "Jordan Kim", "jordan@x.co"), // 57 days ago
  pay("p5", "2026-11-02", 300, "Riley Novak", "riley@x.co"),
  pay("p6", "2026-12-09", 1, "John doe", "john@x.co"), // nobody's agreement
  pay("p7", "2026-12-10", 0, "Refunded Person", "r@x.co"),
];
const r = buildRoster(signed, [{ legal_id: "5", ended_on: null, note: "On vacation until January" }], pays, today);
const c = (name: string) => r.clients.find((x) => x.name === name)!;
assert.equal(r.clients.length, 7); // Sam counted once
assert.equal(c("Sam Patel").progress, "Week 7 of 12");
assert.equal(c("Sam Patel").paid, 1200);
assert.equal(c("Avery Santos").status, "ending");
assert.equal(c("Avery Santos").daysLeft, 11);
assert.equal(c("Old Client").status, "ended");
assert.equal(c("New Person").status, "upcoming");
assert.equal(c("Dennis Heinrich").progress, "Week 11 · monthly");
assert.equal(c("Dennis Heinrich").paid, 640);
assert.equal(c("Dennis Heinrich").paymentLate, false);
assert.equal(c("Jordan Kim").paymentLate, true);
assert.equal(c("Jordan Kim").note, "On vacation until January");
assert.equal(c("Riley Novak").plan!.behind, 300);
assert.equal(c("Riley Novak").plan!.next!.due, "2026-12-02");
assert.equal(r.active, 5);
assert.deepEqual(r.ending.map((x) => x.name), ["Avery Santos"]);
assert.equal(r.clients[0].name, "Avery Santos"); // ending soonest first
assert.deepEqual(r.paymentsDue.map((x) => [x.client.name, x.instalment.due, x.instalment.state]), [["Riley Novak", "2026-12-02", "late"]]);
assert.deepEqual(r.unmatched.map((p) => p.id), ["p6"]);
assert.equal(r.monthlyRecurring, 320); // Dennis only: Jordan's payment is late

// A monthly client Tyler marked as ended.
const ended = buildRoster(signed, [{ legal_id: "4", ended_on: "2026-12-10", note: null }], pays, today);
assert.equal(ended.clients.find((x) => x.name === "Dennis Heinrich")!.status, "ended");

// Tyler extends Sam's package and switches Riley to monthly: his changes win over the agreement, which isn't touched.
const edited = buildRoster(signed, [{ legal_id: "1", ended_on: null, note: null, coaching_weeks: 16, end_date: "2027-02-21" }, { legal_id: "6", ended_on: null, note: null, billing: "monthly" }, { legal_id: "2", ended_on: null, note: null, hidden: true }], pays, today);
const e = (name: string) => edited.clients.find((x) => x.name === name);
assert.equal(e("Sam Patel")!.progress, "Week 7 of 16");
assert.equal(e("Sam Patel")!.end, "2027-02-21");
assert.equal(e("Sam Patel")!.edited, true);
assert.equal(e("Riley Novak")!.billing, "monthly");
assert.equal(e("Riley Novak")!.end, null);
assert.equal(e("Avery Santos"), undefined); // removed from the list
assert.equal(e("Dennis Heinrich")!.edited, false);

// Clients added by hand: no agreement needed, no email needed, and two without emails stay separate.
const byHand = buildRoster([...signed, req({ id: "m1", full_name: "Chris Dalton", email: "", manual: true, start_date: "2026-12-01", end_date: "2027-02-22" }), req({ id: "m2", full_name: "Pat Lee", email: "", manual: true, start_date: "2026-12-08", end_date: "2027-03-01" })], [], [...pays, pay("p9", "2026-12-01", 900, "Chris Dalton")], today);
assert.equal(byHand.clients.filter((x) => x.manual).length, 2);
assert.equal(byHand.clients.find((x) => x.name === "Chris Dalton")!.paid, 900); // matched by full name
assert.equal(byHand.clients.find((x) => x.name === "Pat Lee")!.paid, 0);

// Goals: half the month gone.
assert.deepEqual(pace(4000, 10000, "2026-12-16"), { pct: 40, expected: 5161.29, onPace: false, left: 6000 });
assert.equal(pace(6000, 10000, "2026-12-16").onPace, true);
assert.equal(pace(5, 0, "2026-12-16").pct, 0);

console.log("roster tests passed");

// Down payment + in-house financing that runs past the end of coaching.
import { agreementSections, planSchedule } from "../lib/agreement";
const financed = { total: 3000, payments: 12, firstDue: "2027-01-15", down: 600, downDue: "2026-12-17" };
const sched = planSchedule(financed);
assert.equal(sched.length, 13);
assert.deepEqual(sched[0], { due: "2026-12-17", amount: 600, down: true });
assert.deepEqual([sched[1].amount, sched[12].due], [200, "2027-12-15"]);
assert.equal(sched.reduce((n, x) => n + x.amount, 0), 3000);
assert.equal(planSchedule({ total: 1000, payments: 3, firstDue: "2027-01-31" }).map((x) => x.due).join(), "2027-01-31,2027-02-28,2027-03-31");
const para = (terms: Parameters<typeof agreementSections>[0]) => agreementSections(terms).map((x) => x.paragraphs.join(" ")).join(" ");
const sixMonths = { billing: "package" as const, coachingWeeks: 26, startDate: "2026-12-21", endDate: "2027-06-20" };
const withPlan = para({ ...sixMonths, plan: financed });
assert.ok(withPlan.includes("total price of $3,000.00. The Client will pay $600.00 up front, due Dec 17, 2026 (the “Down Payment”). The Coach agrees to let the Client pay the remaining $2,400.00 in 12 monthly payments of $200.00 each"));
assert.ok(withPlan.includes("The Payment Plan continues after the Term ends"));
assert.ok(!para({ ...sixMonths, plan: { total: 1200, payments: 4, firstDue: "2027-01-01" } }).includes("continues after the Term ends"));
assert.ok(para({ ...sixMonths, payMethod: "financed", price: 2500 }).includes("for a total price of $2,500.00. The Client has chosen to pay for the Term in full through a third-party financing provider (such as Klarna)"));
assert.ok(para({ ...sixMonths, payMethod: "direct" }).includes("Payment for the Term is due in full, in advance."));
assert.ok(para(sixMonths).includes("according to the agreed-upon schedule")); // older agreements read as before
// The roster tracks the down payment as the first thing owed.
const dp = instalments(financed, 600, "2027-01-20");
assert.deepEqual(dp.slice(0, 3).map((x) => x.state), ["paid", "late", "upcoming"]);
assert.equal(dp[0].down, true);
console.log("payment option tests passed");
