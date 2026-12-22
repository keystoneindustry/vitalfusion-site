import { buildPeople, followUps } from "../lib/crm-logic";
import assert from "node:assert/strict";
import { healthProblems, healthRows, type HealthInput } from "../lib/health";
import { rankLeads, scoreLead } from "../lib/lead-score";
import { buildRoster, moneyComing, type RosterInput } from "../lib/roster";
import type { Person } from "../lib/crm-logic";
import type { Pay } from "../lib/revenue";

const today = "2026-12-17";
const person = (o: Partial<Person>): Person => ({ key: "k", crmId: null, email: "a@x.co", name: "A B", phone: null, instagram: null, status: "new", autoClient: false, notes: null, followUpOn: null, lastContactedAt: null, manual: false, firstSeen: "2026-12-16T10:00:00Z", lastSeen: "2026-12-16T10:00:00Z", activities: [{ kind: "calculator", label: "", source: null, at: "2026-12-16T10:00:00Z", detail: null }], sources: [], applied: false, challenge: false, rating: null, goal: null, ad: null, firstSource: null, ...o });

// Lead scoring.
const applied = scoreLead(person({ applied: true, rating: "Hot", phone: "1", activities: [{ kind: "application", label: "", source: null, at: "2026-12-16T10:00:00Z", detail: null }] }), today)!;
assert.equal(applied.score, 79); // 40 applied + 20 hot + 15 last 2 days + 4 phone
assert.equal(applied.level, "hot");
assert.deepEqual(applied.reasons.slice(0, 2), ["Applied for coaching", "Hot on the calculator"]);
const fresh = scoreLead(person({}), today)!;
assert.deepEqual([fresh.score, fresh.level], [15, "cool"]);
const warm = scoreLead(person({ rating: "Warm", ad: { adId: "1", ad: "Hook", adset: null, campaign: null }, activities: [{ kind: "calculator", label: "", source: null, at: "2026-12-16T10:00:00Z", detail: null }, { kind: "blueprint", label: "", source: null, at: "2026-12-15T10:00:00Z", detail: null }] }), today)!;
assert.deepEqual([warm.score, warm.level], [37, "warm"]); // 8 + 10 two freebies + 15 + 4 ad
const stale = scoreLead(person({ status: "contacted", lastContactedAt: "2026-12-01T10:00:00Z", lastSeen: "2026-10-01T10:00:00Z" }), today)!;
assert.equal(stale.score, 0); // never below zero
assert.equal(scoreLead(person({ status: "client" }), today), null);
assert.equal(scoreLead(person({ status: "not_fit" }), today), null);
const ranked = rankLeads([person({ key: "cool" }), person({ key: "hot", applied: true }), person({ key: "client", status: "client" })], today);
assert.deepEqual(ranked.map((r) => r.person.key), ["hot", "cool"]);

// Money still to come.
const at = (d: string) => Math.floor(Date.parse(`${d}T15:00:00Z`) / 1000);
const pay = (id: string, d: string, amount: number, who: string): Pay => ({ id, source: "stripe", amount, created: at(d), who, what: "Coaching", email: null });
const req = (o: Partial<RosterInput> & { id: string; full_name: string }): RosterInput => ({ email: `${o.id}@x.co`, phone: null, billing: "package", coaching_weeks: 26, start_date: "2026-10-01", end_date: "2027-03-31", plan_total: null, plan_payments: null, plan_first_due: null, signed_at: null, ...o });
const roster = buildRoster(
  [
    req({ id: "1", full_name: "Plan Client", plan_total: 3000, plan_payments: 12, plan_first_due: "2026-11-15", plan_down: 600, plan_down_due: "2026-10-01" }), // $200 a month
    req({ id: "2", full_name: "Monthly Paid", billing: "monthly", coaching_weeks: null, end_date: null }),
    req({ id: "3", full_name: "Monthly Unpaid", billing: "monthly", coaching_weeks: null, end_date: null }),
    req({ id: "4", full_name: "Full Pay" }),
    req({ id: "5", full_name: "Done Client", start_date: "2026-03-01", end_date: "2026-08-30", plan_total: 1200, plan_payments: 12, plan_first_due: "2026-03-01" }), // finished coaching, still paying
  ],
  [],
  [pay("a", "2026-10-01", 600, "Plan Client"), pay("b", "2026-11-15", 200, "Plan Client"), pay("c", "2026-12-05", 320, "Monthly Paid"), pay("d", "2026-11-20", 300, "Monthly Unpaid"), pay("e", "2026-10-01", 2500, "Full Pay"), pay("f", "2026-09-01", 700, "Done Client")],
  today,
);
const coming = moneyComing(roster, today, 3);
// Plan Client: Dec 15 payment is late ($200), then Jan, Feb… Done Client paid 7 of 12 ($700): Oct, Nov, Dec late ($300), Jan, Feb.
assert.equal(coming.late, 500);
assert.equal(coming.owed, 2200 + 500); // Plan Client has 11 left ($2,200), Done Client 5 left ($500)
assert.deepEqual(coming.months.map((m) => m.month), ["2026-12", "2027-01", "2027-02"]);
assert.deepEqual([coming.months[0].plans, coming.months[0].monthly], [500, 300]); // late payments + the monthly client who hasn't paid this month yet
assert.deepEqual([coming.months[1].plans, coming.months[1].monthly, coming.months[1].total], [300, 620, 920]);
assert.equal(coming.upcoming[0].name, "Done Client");
assert.equal(coming.upcoming[0].state, "late");
assert.ok(roster.paymentsDue.some((p) => p.client.name === "Done Client")); // finished coaching but still owes

// Connections check.
const now = new Date("2026-12-17T18:00:00Z");
const good: HealthInput = { now, stripe: "ok", commas: "ok", cal: { connected: true }, resend: { configured: true, at: "2026-12-17T17:30:00Z", note: null }, drive: { configured: true, ok: true }, ai: { configured: true, lastUsed: "2026-12-17T12:00:00Z" }, instagram: { fetchedAt: "2026-12-17T11:52:00Z" }, competitors: { handles: 3, fetchedAt: "2026-12-14T10:38:00Z" }, adSpend: { lastDay: "2026-12-17" }, weeklyEmail: { on: true, lastWeek: "2026-12-14" } };
assert.equal(healthProblems(healthRows(good)).length, 0);
assert.equal(healthRows(good).length, 10);
assert.deepEqual(healthProblems(healthRows({ ...good, drive: { configured: true, ok: true, challenge: false } })).map((r) => [r.name, r.state]), [["Google Drive", "warn"]]); // older script: no challenge folders
assert.equal(healthProblems(healthRows({ ...good, drive: { configured: true, ok: true, challenge: true } })).length, 0);
const bad = healthRows({ ...good, commas: "error", drive: { configured: true, ok: false, error: "Wrong secret" }, instagram: { fetchedAt: "2026-12-08T11:43:00Z" }, adSpend: { lastDay: "2026-12-06" }, competitors: { handles: 0, fetchedAt: null }, weeklyEmail: { on: false, lastWeek: null } });
assert.deepEqual(healthProblems(bad).map((r) => [r.name, r.state]), [["Commas", "down"], ["Google Drive", "down"], ["Instagram numbers", "down"], ["Meta ad spend", "warn"]]);
assert.ok(bad.find((r) => r.name === "Instagram numbers")!.detail.includes("9 days ago"));
assert.ok(bad.find((r) => r.name === "Meta ad spend")!.detail.includes("11 days ago"));
assert.equal(bad.find((r) => r.name === "Coaches you watch")!.state, "off"); // not set up is a choice, not a fault
assert.ok(bad.find((r) => r.name === "Google Drive")!.detail.includes("Wrong secret"));

console.log("portal extras tests passed");

// 90-Day Challenge sign-ups count as someone asking to work with Tyler, and say so in their own words.
{
  const [c] = buildPeople([{ id: 1, kind: "challenge", email: "sam@x.co", name: "Sam", source: "Facebook Ad", created_at: "2026-12-16T10:00:00Z", details: { phone: "4105550134", instagram: "@sam", goal: "Lose fat and get lean", obstacle: "Staying consistent", start: "Yes, I'm ready" } }], [], []);
  assert.ok(c.applied && c.challenge && c.phone === "4105550134" && c.instagram === "@sam");
  assert.equal(c.activities[0].detail, "stopped by: Staying consistent · ready to start: Yes, I'm ready");
  assert.match(followUps([c], "2026-12-16")[0].reason, /^Signed up for the challenge today/);
  assert.ok(scoreLead(c, "2026-12-16")!.reasons.includes("Signed up for the challenge"));
}
console.log("challenge lead tests passed");
