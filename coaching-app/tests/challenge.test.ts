import assert from "node:assert/strict";
import { agreementSections } from "../lib/agreement";
import { buildChallenge, challengeLeads, challengeNeeds, dayNinety, nextStart, parseChallengeSettings, payLinkFor, payText, smsLink, whereLabel, type ProgressRow } from "../lib/challenge";
import { legalSignedClientEmail } from "../lib/email";
import { buildPeople } from "../lib/crm-logic";
import type { LegalRequest } from "../lib/legal";
import { packageOf } from "../lib/legal";
import { parseNewClient, termsOf } from "../lib/new-client";
import type { Pay } from "../lib/revenue";

const at = (d: string) => Math.floor(Date.parse(`${d}T15:00:00Z`) / 1000);
const pay = (id: string, d: string, amount: number, who: string, email: string | null = null): Pay => ({ id, source: "commas", amount, created: at(d), who, what: "90 Day Challenge", email });
const contact = { fullName: "", address: "", email: "", phone: "555-1111", dob: "1990-05-05", emergencyName: "", emergencyPhone: "" };
const req = (o: Partial<LegalRequest> & { id: string; full_name: string; email: string }): LegalRequest => ({
  token: `tok-${o.id}`, phone: null, billing: "package", coaching_weeks: 13, start_date: "2027-01-04", end_date: "2027-04-03", include_parq: true, plan_total: null, plan_payments: null, plan_first_due: null, pay_method: "direct", price_total: 600, program: "challenge",
  status: "signed", last_sent_at: "2026-12-22T15:00:00Z", opened_at: null, version: null, contact, parq: Array(7).fill(false), parq_any_yes: false, parq_explanation: null, signed_name: o.full_name, signed_at: "2026-12-22T18:00:00Z", signer_ip: null, pdf_path: "x.pdf", created_at: "2026-12-22T15:00:00Z", ...o,
});
const prog = (legal_id: string, o: Partial<ProgressRow> = {}): ProgressRow => ({ legal_id, in_trainerize: false, form_done: false, plan_live: false, paid_by_hand: false, health_ok: false, checkin_group: null, checkins: {}, ...o });
const all = { in_trainerize: true, form_done: true, plan_live: true };

// Dates: January 4 first, then Mondays (never the same day). Day 90 of January 4 is April 3.
assert.equal(nextStart("2026-12-22"), "2027-01-04");
assert.equal(nextStart("2027-01-03"), "2027-01-04");
assert.equal(nextStart("2027-01-04"), "2027-01-11");
assert.equal(nextStart("2027-01-10"), "2027-01-11");
assert.equal(dayNinety("2027-01-04"), "2027-04-03");

const requests = [
  req({ id: "a", full_name: "Ana Lopez", email: "ana@x.co" }), // paid in full
  req({ id: "b", full_name: "Ben Cole", email: "ben@x.co", status: "sent", signed_at: null, contact: null, parq: null, parq_any_yes: null, last_sent_at: "2026-12-20T15:00:00Z" }), // not signed
  req({ id: "c", full_name: "Cam Diaz", email: "cam@x.co", price_total: null, pay_method: null, plan_total: 660, plan_payments: 3, plan_first_due: "2026-12-22" }), // plan, first paid
  req({ id: "d", full_name: "Dee Fox", email: "dee@x.co", parq: [false, false, false, false, true, false, false], parq_any_yes: true, parq_explanation: "Bad knee" }), // signed, not paid, health yes
  req({ id: "e", full_name: "Eli Gray", email: "eli@x.co", contact: { ...contact, dob: "2010-01-01" } }), // paid under another name, under 18
  req({ id: "f", full_name: "Full Coaching", email: "full@x.co", program: null }), // not in the challenge
  req({ id: "g", full_name: "Gone Person", email: "gone@x.co" }), // removed
];
const pays = [pay("1", "2026-12-22", 600, "Ana Lopez", "ana@x.co"), pay("2", "2026-12-22", 220, "Cam Diaz", "cam@x.co"), pay("3", "2026-12-22", 600, "Someone Else", "z@x.co")];
const notes = [{ legal_id: "g", ended_on: null, note: null, hidden: true }];
const progress = [prog("a", all), prog("e", { paid_by_hand: true })];
const list = buildChallenge(requests, notes, progress, pays, "2026-12-23");
const get = (id: string, l = list) => l.find((c) => c.id === id)!;
assert.deepEqual(list.map((c) => c.id).sort(), ["a", "b", "c", "d", "e"]);
assert.equal(get("a").stage, "ready");
assert.deepEqual(get("a").money, { state: "paid", label: "Paid $600", started: true });
assert.equal(whereLabel(get("a")), "Starts Jan 4");
assert.equal(get("b").stage, "forms");
assert.deepEqual(get("c").money, { state: "part", label: "1 of 3 payments", started: true });
assert.equal(get("c").stage, "setup");
assert.equal(get("d").money.state, "none");
assert.equal(get("d").health?.yes.length, 1);
assert.ok(get("d").health!.yes[0].startsWith("Do you have a bone"));
assert.equal(get("e").money.label, "Paid, marked by you");
assert.ok(get("e").under18 && !get("a").under18);
assert.deepEqual(get("a").checkpoints.map((c) => c.date), ["2027-02-02", "2027-03-04", "2027-03-19", "2027-04-03"]);

// What needs Tyler: urgent first, and each person's next step only.
const needs = challengeNeeds(list, "2026-12-23");
const of = (id: string, n = needs) => n.filter((x) => x.id === id).map((x) => x.text);
assert.deepEqual(of("a"), []);
assert.deepEqual(of("b"), ["Hasn't signed their forms, sent 3 days ago"]);
assert.deepEqual(of("c"), ["Add them to Trainerize and send the onboarding form"]);
assert.deepEqual(of("d"), ["Answered yes to a health question. Read it before you build their plan.", "Signed, but no payment found yet"]);
assert.ok(needs[0].hot && !needs[needs.length - 1].hot);

// During the 90 days: day and week count, checkpoints, missed check-ins, a late plan payment.
const during = buildChallenge(requests, notes, [prog("a", { ...all, checkins: { "3": "missed", "4": "missed", "2": "done" } }), prog("c", all)], pays, "2027-02-02");
assert.equal(get("a", during).day, 30);
assert.equal(get("a", during).week, 5);
assert.equal(get("a", during).stage, "running");
assert.deepEqual(of("a", challengeNeeds(during, "2027-02-02")), ["Missed two check-ins in a row. Call them.", "Day 30 is today: form and photos"]);
assert.equal(get("c", during).money.state, "late");
assert.ok(get("c", during).money.label.includes("$220 late"));
const last = buildChallenge(requests, notes, progress, pays, "2027-04-03");
assert.equal(get("a", last).day, 90);
assert.equal(get("a", buildChallenge(requests, notes, progress, pays, "2027-04-04")).stage, "finished");
// A part payment on a paid-in-full price isn't "paid"; a small discount is.
assert.equal(buildChallenge([requests[0]], [], [], [pay("9", "2026-12-22", 200, "Ana Lopez", "ana@x.co")], "2026-12-23")[0].money.state, "part");
assert.equal(buildChallenge([requests[0]], [], [], [pay("9", "2026-12-22", 580, "Ana Lopez", "ana@x.co")], "2026-12-23")[0].money.state, "paid");

// Leads: challenge sign-ups without forms yet.
const lead = (id: number, email: string, kind = "challenge") => ({ id, kind, email, name: email.split("@")[0], source: null, created_at: "2026-12-22T17:00:00Z", details: { phone: "555-2222" } });
const people = buildPeople([lead(1, "new@x.co"), lead(2, "ana@x.co"), lead(3, "calc@x.co", "calculator")], [], []);
assert.deepEqual(challengeLeads(people, requests).map((p) => p.email), ["new@x.co"]);

// The agreement: 90 days for the challenge, weeks for everyone else, and nothing else changes.
const para = (p: Parameters<typeof agreementSections>[0]) => agreementSections(p).flatMap((s) => s.paragraphs).find((x) => x.startsWith("Coaching package"))!;
const base = { name: "Ana Lopez", email: "ana@x.co", phone: "", kind: "package" as const, start: "2027-01-04", length: "13", unit: "weeks" as const, end: "2027-04-03", pay: "plan" as const, price: "660", down: "", downDue: "", payments: "3", firstDue: "2026-12-22", note: "" };
const c = parseNewClient(base, "2026-12-22").client!;
assert.equal(c.coaching_weeks, 13);
assert.ok(para(termsOf(c, "challenge")).includes("purchasing 90 days of online coaching (The 90-Day Challenge), beginning January 4, 2027 and ending April 3, 2027") || para(termsOf(c, "challenge")).includes("90 days of online coaching (The 90-Day Challenge), beginning Jan 4, 2027 and ending Apr 3, 2027"));
assert.ok(para(termsOf(c)).includes("purchasing 13 weeks of online coaching, beginning"));
assert.ok(para(packageOf(requests[0])).includes("90 days of online coaching (The 90-Day Challenge)"));
assert.ok(para(packageOf(requests[5])).includes("13 weeks of online coaching, beginning"));

// The money-back guarantee is in every challenge agreement and in no other.
const guarantee = (p: Parameters<typeof agreementSections>[0]) => agreementSections(p).flatMap((s) => s.paragraphs).filter((x) => x.startsWith("90-day money-back guarantee")).length;
assert.equal(guarantee(termsOf(c, "challenge")), 1);
assert.equal(guarantee(packageOf(requests[0])), 1);
assert.equal(guarantee(termsOf(c)), 0);
assert.equal(guarantee(packageOf(requests[5])), 0);

// Settings and text links.
assert.deepEqual(parseChallengeSettings({ price: "$1,200", planTotal: "", planPayments: "3", payUrl: "https://pay.example/x", planUrl: "" }), { ok: { price: "1200", planTotal: "", planPayments: "3", payUrl: "https://pay.example/x", planUrl: "" } });
assert.ok("error" in parseChallengeSettings({ price: "", planTotal: "", planPayments: "", payUrl: "javascript:alert(1)", planUrl: "" }));
assert.ok("error" in parseChallengeSettings({ price: "abc", planTotal: "", planPayments: "", payUrl: "", planUrl: "" }));
assert.equal(smsLink("(410) 555-0100", "Hi there"), "sms:4105550100?&body=Hi%20there");

const links = { payUrl: "https://pay.example/full", planUrl: "https://pay.example/plan" };
assert.equal(payLinkFor({ schedule: null }, links), links.payUrl);
assert.equal(payLinkFor({ schedule: [] }, links), links.planUrl);
assert.ok(payText("Ana", links.payUrl).endsWith(links.payUrl));

// The forms' receipt never mentions payment: Tyler sends that link himself.
for (const challenge of [true, false]) {
  const mail = legalSignedClientEmail("Ana", { challenge });
  assert.ok(!/pay/i.test(mail.text) && !/payment|checkout/i.test(mail.html));
}

console.log("challenge.test.ts passed");
