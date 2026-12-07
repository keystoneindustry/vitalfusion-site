import assert from "node:assert/strict";
import { checkinDay, cleanTicks, groupDone, isTickKey, replyByDay, setTick, TICK_GROUPS, todayTasks } from "../lib/start";
import { nextStep, stepIndex, stepLabel, stepPath } from "../lib/onboarding";

// Today: three tasks, in order, with the current one open.
const fresh = todayTasks("agreement");
assert.deepEqual(fresh.map((t) => t.state), ["current", "locked", "locked"]);
assert.equal(fresh[0].path, "/onboarding/agreement");
assert.deepEqual(todayTasks("kickoff").map((t) => t.state), ["done", "done", "current"]);
assert.ok(todayTasks("done").every((t) => t.state === "done"));
assert.ok(fresh.every((t) => t.title && t.why && t.time));

// Clients saved on a step that no longer exists land on the right one.
assert.deepEqual(todayTasks("welcome").map((t) => t.state), ["current", "locked", "locked"]);
assert.deepEqual(todayTasks("install").map((t) => t.state), ["current", "locked", "locked"]);
assert.deepEqual(todayTasks("how_it_works").map((t) => t.state), ["done", "done", "current"]);
assert.equal(stepIndex("how_it_works"), stepIndex("kickoff"));
assert.equal(nextStep("how_it_works"), "done");
assert.equal(stepPath("welcome"), "/onboarding/agreement");
assert.equal(stepLabel("install"), "Sign your coaching agreement");
assert.equal(stepLabel("done"), null);

// Ticks: only known keys, only true.
assert.deepEqual(cleanTicks({ app: true, scales: false, hack: true, photos: "yes" }), { app: true });
assert.deepEqual(cleanTicks(null), {});
assert.deepEqual(cleanTicks(["app"]), {});
assert.deepEqual(setTick({}, "app", true), { app: true });
assert.deepEqual(setTick({ app: true, scales: true }, "app", false), { scales: true });
assert.deepEqual(setTick({ app: true }, "nope", true), { app: true });
assert.ok(isTickKey("weighin") && !isTickKey("__proto__"));
assert.equal(groupDone(TICK_GROUPS[0], { app: true, scales: true, form: true }), 2);
// Every key is unique across the groups.
const keys = TICK_GROUPS.flatMap((g) => g.items.map((i) => i.key));
assert.equal(new Set(keys).size, keys.length);

// Check-in day comes from the onboarding form.
assert.equal(checkinDay({ photoDay: "Sunday" }), "Sunday");
assert.equal(checkinDay({ photoDay: " friday " }), "Friday");
assert.equal(checkinDay({ photoDay: "Someday" }), null);
assert.equal(checkinDay({}), null);
assert.equal(checkinDay(null), null);
assert.equal(replyByDay("Sunday"), "Monday");
assert.equal(replyByDay("Saturday"), "Sunday");

console.log("start tests passed");
