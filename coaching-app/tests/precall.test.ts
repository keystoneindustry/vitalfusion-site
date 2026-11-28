import assert from "node:assert/strict";
import { duePrecalls, firstName, isStrategyCall } from "../lib/precall";
import { precallEmail } from "../lib/email";
import { youtubeId } from "../lib/settings";
import type { Call } from "../lib/cal";

const now = new Date("2026-11-28T14:00:00Z");
const call = (uid: string, title: string, hoursAhead: number, email: string | null = "a@x.com"): Call => ({
  uid, title, start: new Date(now.getTime() + hoursAhead * 3600000).toISOString(), end: null, who: "albert constabile", email, link: null, timeZone: "America/Chicago",
});
assert.equal(isStrategyCall("Strategy Session"), true);
assert.equal(isStrategyCall("Check In Call"), false);
const due = duePrecalls(
  [call("a", "Strategy Session", 4), call("b", "Strategy Session", 4.6), call("c", "Strategy Session", 3.6), call("d", "Check In Call", 4), call("e", "Strategy Session", 0.4), call("f", "Strategy Session", 1), call("g", "Strategy Session", 4, null)],
  now,
);
assert.deepEqual(due.map((c) => c.uid), ["a", "c", "f"]);
assert.equal(firstName("albert constabile"), "Albert");
assert.equal(firstName("x@y.com"), "there");

assert.equal(youtubeId("https://youtu.be/MEyX498Ft0c"), "MEyX498Ft0c");
assert.equal(youtubeId("https://www.youtube.com/watch?v=MEyX498Ft0c&t=3"), "MEyX498Ft0c");
assert.equal(youtubeId("https://www.loom.com/share/abc"), null);

const e = precallEmail({ firstName: "Albert", start: "2026-11-28T18:00:00Z", timeZone: "America/Chicago", videoUrl: "https://youtu.be/MEyX498Ft0c", joinUrl: "https://app.cal.com/video/xyz", title: "Strategy Session" });
assert.equal(e.subject, "Before our call at 12:00 PM today 🎥");
assert.match(e.html, /12:00 PM CST/);
assert.match(e.html, /img\.youtube\.com\/vi\/MEyX498Ft0c/);
assert.match(e.html, /app\.cal\.com\/video\/xyz/);
assert.match(e.text, /strategy session today at 12:00 PM CST/);
const loom = precallEmail({ firstName: "A", start: "2026-11-28T18:00:00Z", timeZone: "Bad/Zone", videoUrl: "https://www.loom.com/share/abc", joinUrl: null, title: "Strategy Session" });
assert.match(loom.html, /1:00 PM EST/); // falls back to Eastern
assert.doesNotMatch(loom.html, /img\.youtube/);
console.log("precall ok");
