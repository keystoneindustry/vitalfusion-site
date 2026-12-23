import assert from "node:assert/strict";
import { challengeDetails, challengeEmail, coachChallengeEmail, hasStarted, startQuestion, validateChallengeLead } from "../lib/challenge";
import { pixelAllowed } from "../lib/pixel";

const good = { goal: "lose_fat", age: "35-44", block: "consistency", start: "yes", name: "  Sam   Reed ", email: "Sam@Example.com", phone: "(410) 555-0134", social: "samreed", source: "Facebook Ad" };
const v = validateChallengeLead(good);
assert.ok(v.ok);
if (v.ok) {
  assert.equal(v.data.name, "Sam Reed");
  assert.equal(v.data.email, "sam@example.com");
  assert.equal(v.data.social, "@samreed");
  assert.deepEqual(challengeDetails(v.data), { phone: "(410) 555-0134", instagram: "@samreed", goal: "Lose fat and get lean", age: "35 to 44", obstacle: "Staying consistent", start: "Yes, I'm ready to start and invest in myself" });
  const coach = coachChallengeEmail({ ...v.data, name: "<b>Sam</b>" });
  assert.ok(coach.html.includes("sms:4105550134") && !coach.html.includes("<b>Sam</b>"));
  assert.ok(challengeEmail(v.data, false).text.includes("January 4"));
  assert.ok(!challengeEmail(v.data, true).text.includes("January 4"));
  assert.ok(!/\$\d|price/i.test(challengeEmail(v.data, false).text));
}
// Phone and email are required; Instagram / Facebook isn't.
const none = validateChallengeLead({ ...good, phone: "555-0134", email: "nope", social: "" });
assert.ok(!none.ok && none.errors.phone && none.errors.email && !none.errors.social);
assert.ok(validateChallengeLead({ ...good, social: "" }).ok);
assert.ok(!validateChallengeLead({ ...good, goal: "hack" }).ok);
assert.ok(!validateChallengeLead(null).ok);
// Age is asked on the form; the API lets it through without one for pages opened before the question existed.
assert.ok(!validateChallengeLead({ ...good, age: "" }).ok);
assert.ok(validateChallengeLead({ ...good, age: undefined }, true).ok);
assert.ok(!validateChallengeLead({ ...good, age: "12" }, true).ok);
// They know it's paid before they sign up, but never the amount.
assert.ok(/paid/.test(startQuestion(false)) && !/\$|\d{3}/.test(startQuestion(false)));
// Switches at midnight Eastern on January 4.
assert.equal(hasStarted(new Date("2027-01-03T23:59:00-05:00")), false);
assert.equal(hasStarted(new Date("2027-01-04T00:00:00-05:00")), true);
assert.notEqual(startQuestion(true), startQuestion(false));
// The Meta Pixel runs on the live site only, and never for visitors who opted out.
assert.ok(pixelAllowed("vitalfusioncoaching.com", false) && pixelAllowed("www.vitalfusioncoaching.com", false));
assert.ok(!pixelAllowed("vitalfusioncoaching.com", true) && !pixelAllowed("localhost", false) && !pixelAllowed("x.vercel.app", false));
console.log("challenge tests passed");
