import assert from "node:assert/strict";
import { coachFlags } from "../lib/coach-flags";
import type { ClientRow } from "../lib/clients";

const now = new Date("2026-12-07T15:00:00Z");
const today = "2026-12-07";
const base: ClientRow = {
  id: "c1", user_id: null, full_name: "Jordan Kim", email: "j@x.co", phone: null, stage: "onboarding", billing: "package",
  coaching_weeks: 12, start_date: "2026-12-08", end_date: "2027-03-01", timezone: "America/New_York", notes: null,
  invited_at: "2026-12-06T15:00:00Z", first_signed_in_at: "2026-12-06T16:00:00Z", last_seen_at: "2026-12-07T12:00:00Z",
  created_at: "2026-12-06T15:00:00Z", updated_at: "2026-12-07T12:00:00Z", onboarding_step: "questions", onboarding_completed_at: null,
  kickoff_at: null, kickoff_booking_uid: null, health_flag: false, health_note: null, in_trainerize: true,
};
const texts = (c: Partial<ClientRow>) => coachFlags([{ ...base, ...c }], today, now).map((f) => f.text);

// Moving along, already in Trainerize: nothing to do.
assert.deepEqual(texts({}), []);
// Not in Trainerize yet: that comes first.
assert.ok(texts({ in_trainerize: false })[0].includes("Add Jordan Kim to Trainerize"));
assert.equal(texts({ in_trainerize: false, stage: "finished" }).length, 0);
// Health questions.
assert.ok(texts({ health_flag: true }).some((t) => t.includes("answered YES")));
// Invite never opened.
assert.ok(texts({ stage: "invited", first_signed_in_at: null, last_seen_at: null, invited_at: "2026-12-03T15:00:00Z" }).some((t) => t.includes("hasn't opened their invite")));
assert.equal(texts({ stage: "invited", first_signed_in_at: null, last_seen_at: null }).length, 0); // only a day ago
// Stopped partway (also for a step that no longer exists).
assert.ok(texts({ last_seen_at: "2026-12-04T12:00:00Z" }).some((t) => t.includes("stopped at “Fill in your onboarding form”")));
assert.ok(texts({ onboarding_step: "welcome", last_seen_at: "2026-12-04T12:00:00Z" }).some((t) => t.includes("Sign your coaching agreement")));
// Finished setup: no call time, or a call coming up.
assert.ok(texts({ onboarding_step: "done" }).some((t) => t.includes("no kickoff call time")));
const ahead = texts({ onboarding_step: "done", kickoff_at: "2026-12-11T19:00:00Z" });
assert.ok(ahead.length === 1 && ahead[0].includes("Build Jordan Kim's plan in Trainerize") && ahead[0].includes("Dec 11"));
assert.equal(texts({ onboarding_step: "done", kickoff_at: "2026-12-01T19:00:00Z" }).length, 0);
// Renewal.
assert.ok(texts({ onboarding_step: "done", kickoff_at: "2026-09-01T19:00:00Z", stage: "active", end_date: "2026-12-15" }).some((t) => t.includes("renewal coming up")));

console.log("coach flags tests passed");
