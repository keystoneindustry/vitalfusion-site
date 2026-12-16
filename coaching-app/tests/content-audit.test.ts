import assert from "node:assert/strict";
import { auditStats, ctaKeyword, median, mergePosts, postsForAi } from "../lib/content-audit";
import type { SocialPost } from "../lib/social";

const post = (id: string, day: string, views: number, extra: Partial<SocialPost> = {}): SocialPost => ({ id, posted_at: `${day}T15:00:00+0000`, is_reel: true, kind: "reel", views, reach: views, likes: 10, comments: 1, shares: 2, saves: 10, avg_watch_time_ms: 12000, caption: `Hook ${id}`, ...extra });

// The same post in several snapshots: the newest snapshot's numbers win.
const merged = mergePosts([
  { day: "2026-12-08", posts: [post("a", "2026-12-07", 500), post("b", "2026-12-06", 900)] },
  { day: "2026-12-16", posts: [post("c", "2026-12-15", 100), post("a", "2026-12-07", 2000)] },
  { day: "2026-12-10", posts: null },
]);
assert.deepEqual(merged.map((p) => p.id), ["c", "a", "b"]);
assert.equal(merged.find((p) => p.id === "a")!.views, 2000);

assert.equal(median([]), 0);
assert.equal(median([5, 1, 9]), 5);
assert.equal(median([1, 3, 5, 100]), 4);

assert.equal(ctaKeyword("Comment “BLUEPRINT” for the full blueprint"), "BLUEPRINT");
assert.equal(ctaKeyword("comment PLAN and I'll send it"), "PLAN");
assert.equal(ctaKeyword("Comment below what you think"), null);
assert.equal(ctaKeyword("What do you think?"), null);
assert.equal(ctaKeyword(undefined), null);

const now = new Date("2026-12-16T18:00:00Z");
const posts: SocialPost[] = [
  post("new", "2026-12-16", 50), // posted 3 hours ago: left out
  post("p1", "2026-12-14", 26000, { saves: 8, shares: 11, avg_watch_time_ms: 22000 }),
  post("p2", "2026-12-13", 5000, { saves: 174, shares: 22, caption: "Comment “BLUEPRINT” for the full blueprint\nmore", avg_watch_time_ms: 14600 }),
  post("p3", "2026-12-13", 1300, { avg_watch_time_ms: 5000 }),
  post("p4", "2026-12-12", 600, { is_reel: false, kind: "carousel", avg_watch_time_ms: null, saves: 3, shares: 0 }),
  post("p5", "2026-12-12", 1200),
];
const s = auditStats(posts, now);
assert.equal(s.posts.length, 5);
assert.equal(s.medianViews, 1300);
assert.equal(s.from, "2026-12-12");
assert.equal(s.to, "2026-12-14");
assert.equal(s.top[0].id, "p1");
assert.equal(s.top[0].multiple, 20);
assert.equal(s.bottom.length, 0); // too few posts to call anything a flop
assert.deepEqual(s.byFormat.map((g) => [g.label, g.posts]), [["Reels", 4], ["Carousels", 1]]);
const p2 = s.posts.find((p) => p.id === "p2")!;
assert.equal(p2.keyword, "BLUEPRINT");
assert.equal(p2.hook, "Comment “BLUEPRINT” for the full blueprint");
assert.equal(p2.saveRate, 34.8);
assert.equal(s.mostSaved[0].id, "p2");
assert.deepEqual(s.byCta.map((g) => g.posts), [1, 4]);
assert.equal(s.byCta[0].saveRate, 34.8);
assert.deepEqual(s.byLength.map((g) => g.posts), [1, 2, 1]);
assert.equal(s.byLength[0].avgWatch, 22);

const text = postsForAi(s);
assert.equal(text.split("\n").length, 5);
assert.ok(text.includes("26000 views (20x median)"));
assert.ok(!text.includes("\nmore")); // captions are flattened to one line

// Nothing saved yet.
const empty = auditStats([], now);
assert.equal(empty.posts.length, 0);
assert.equal(empty.medianViews, 0);
assert.equal(empty.from, null);

console.log("content audit tests passed");
