import assert from "node:assert/strict";
import { parseHandles, watchForAi, watchSummary, type WatchedPost } from "../lib/competitors";
import { leadContext } from "../lib/lead-draft";
import type { Person } from "../lib/crm-logic";

assert.deepEqual(parseHandles("@Coach.One, https://www.instagram.com/other_coach/?hl=en\ncoach.one  bad handle! "), ["coach.one", "other_coach", "bad"]);
assert.deepEqual(parseHandles(""), []);
assert.equal(parseHandles(Array.from({ length: 14 }, (_, i) => `coach${i}`).join(" ")).length, 10);

const now = new Date("2026-12-16T18:00:00Z");
const post = (id: string, handle: string, day: string, views: number, caption = `Hook ${id}\nrest`): WatchedPost => ({ post_id: id, handle, posted_at: `${day}T12:00:00Z`, kind: "reel", caption, views, likes: 10, comments: 1, permalink: null, followers: handle === "big" ? 900000 : 12000, fetched_at: "2026-12-14T10:00:00Z" });
const posts = [post("b1", "big", "2026-12-10", 400000), post("b2", "big", "2026-12-08", 500000), post("b3", "big", "2026-12-05", 450000), post("s1", "small", "2026-12-12", 90000), post("s2", "small", "2026-12-09", 6000), post("s3", "small", "2026-12-06", 5000), post("old", "small", "2026-11-01", 999999), post("x1", "removed", "2026-12-12", 5)];
const s = watchSummary(posts, ["big", "small", "nodata"], now);
// The small account's breakout beats the big account's ordinary post.
assert.equal(s.top[0].post_id, "s1");
assert.equal(s.top[0].multiple, 1.9); // 90,000 against their typical 48,000
assert.ok(!s.top.some((p) => p.post_id === "old")); // too old to be "recent"
assert.ok(!s.top.some((p) => p.handle === "removed")); // a handle he stopped watching
assert.equal(s.top[0].hook, "Hook s1");
assert.deepEqual(s.handles.map((h) => [h.handle, h.posts]), [["big", 3], ["small", 4], ["nodata", 0]]);
assert.equal(s.lastFetched, "2026-12-14T10:00:00Z");
assert.ok(watchForAi(s).startsWith("- @small | 2026-12-12 | reel | 90000 views"));

// What the message drafter is told about a lead.
const p = { key: "e:sam@x.co", name: "Sam Patel", email: "sam@x.co", phone: null, instagram: "@sam", status: "new", applied: true, notes: "Asked about price", followUpOn: null, lastContactedAt: null, goal: "Lose fat", rating: "Hot", firstSource: "instagram", ad: null, manual: false, autoClient: false, crmId: null, firstSeen: "2026-12-14T10:00:00Z", activities: [{ at: "2026-12-14T10:00:00Z", label: "Applied for coaching", detail: null, source: "instagram" }] } as unknown as Person;
const ctx = leadContext(p, "2026-12-16", "");
assert.ok(ctx.includes("First name: Sam"));
assert.ok(ctx.includes("has APPLIED for coaching"));
assert.ok(ctx.includes("- 2026-12-14: Applied for coaching, from instagram"));
assert.ok(ctx.includes("not provided"));
assert.ok(!ctx.includes("sam@x.co")); // no contact details are sent to the AI
assert.ok(leadContext(p, "2026-12-16", "how much is it?").includes('pasted by Tyler): "how much is it?"'));

console.log("competitor + lead draft tests passed");
