import assert from "node:assert/strict";
import { weekRange, weeklyEmail, type WeeklyData } from "../lib/weekly";
import { callStats } from "../lib/call-outcomes";
import { toPastCalls } from "../lib/cal";

// Last week is always the full Monday–Sunday before today.
assert.deepEqual(weekRange("2026-12-21"), { thisMonday: "2026-12-21", start: "2026-12-14", end: "2026-12-20", prevStart: "2026-12-07", prevEnd: "2026-12-13" }); // a Monday
assert.equal(weekRange("2026-12-16").start, "2026-12-07"); // a Wednesday
assert.equal(weekRange("2026-12-20").start, "2026-12-07"); // a Sunday
assert.equal(weekRange("2027-01-04").start, "2026-12-28");

const data: WeeklyData = {
  range: "Dec 14 to Dec 20", revenue: 2220, revenuePrev: 1500, leads: 31, leadsPrev: 31, applications: 4,
  calls: { held: 5, showed: 3, closed: 1, unmarked: 1 }, newClients: ["Sam Patel"],
  bestSource: { name: "Instagram", leads: 14 }, bestPost: { hook: "These DO NOT matter <b>for fat loss", views: 26481, saves: 8, link: null },
  followers: { now: 5510, change: 28 }, ahead: { calls: 3, followUps: 6, ending: ["Avery Santos (11 days)"], paymentsDue: [] },
  goals: [{ label: "Revenue", line: "$5,320 of $10,000, behind pace by $1,100" }], link: "https://app.example/coach",
};
const e = weeklyEmail(data);
assert.equal(e.subject, "Your week: $2,220 in, 31 new leads, 5 calls");
assert.ok(e.text.includes("Revenue: $2,220 (up from $1,500)"));
assert.ok(e.text.includes("New leads: 31 (same as the week before)"));
assert.ok(e.text.includes("Strategy calls: 5 (3 showed, 1 closed, 1 not marked yet)"));
assert.ok(e.text.includes("Finishing within 14 days: Avery Santos (11 days)"));
assert.ok(e.html.includes("&lt;b&gt;for fat loss")); // captions can't inject markup
assert.ok(!e.html.includes("<b>for fat loss"));
const quiet = weeklyEmail({ ...data, revenue: 0, leads: 1, calls: { held: 0, showed: 0, closed: 0, unmarked: 0 }, ahead: { calls: 0, followUps: 0, ending: [], paymentsDue: [] }, goals: [], bestPost: null, bestSource: null });
assert.equal(quiet.subject, "Your week: $0 in, 1 new lead, 0 calls");
assert.ok(quiet.text.includes("Nothing urgent on the list."));

// Past strategy sessions only: not cancelled, not other call types, not in the future, newest first.
const now = new Date("2026-12-16T18:00:00Z");
const b = (uid: string, title: string, start: string, status = "accepted") => ({ uid, title: `${title} between Tyler Kendrick and X`, start, status, attendees: [{ name: `Lead ${uid}`, email: `L${uid}@X.co` }] });
const past = toPastCalls([b("1", "Strategy Session", "2026-12-10T15:00:00Z"), b("2", "Check In Call", "2026-12-11T15:00:00Z"), b("3", "Strategy Session", "2026-12-12T15:00:00Z", "cancelled"), b("4", "Strategy Session", "2026-12-15T15:00:00Z"), b("5", "Strategy Session", "2026-12-18T15:00:00Z"), b("6", "Strategy Session", "2026-10-01T15:00:00Z")], now);
assert.deepEqual(past.map((c) => c.uid), ["4", "1"]);
assert.equal(past[0].email, "l4@x.co");

// Show rate is of the calls marked; close rate is of the ones who showed. "Closed" implies they showed.
const o = (uid: string, showed: boolean | null, closed: boolean | null) => ({ booking_uid: uid, email: null, name: null, start_at: null, showed, closed });
const s = callStats([{ uid: "a" }, { uid: "b" }, { uid: "c" }, { uid: "d" }, { uid: "e" }], [o("a", true, true), o("b", true, false), o("c", false, null), o("d", null, true), o("zzz", true, true)]);
assert.deepEqual(s, { held: 5, marked: 4, showed: 3, noShow: 1, closed: 2, unmarked: 1, showRate: 75, closeRate: 67 });
assert.equal(callStats([], []).showRate, null);

console.log("weekly tests passed");
