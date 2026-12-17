/**
 * Competitor watch: public posts from the coaches Tyler chooses to watch (table competitor_posts, filled weekly by a
 * scheduled Claude task that reads the handles from the `watch_handles` setting). Pure helpers + loaders.
 */
import { median } from "./content-audit";
import { db } from "./supabase";

export type WatchedPost = { post_id: string; handle: string; posted_at: string | null; kind: string | null; caption: string | null; views: number | null; likes: number | null; comments: number | null; permalink: string | null; followers: number | null; fetched_at: string };
export type WatchTop = WatchedPost & { multiple: number | null; hook: string };
export type WatchSummary = { handles: { handle: string; posts: number; medianViews: number; followers: number | null }[]; top: WatchTop[]; lastFetched: string | null };

/** "@coach, https://instagram.com/other.coach/" → ["coach", "other.coach"]. At most 10, lowercase, no duplicates. */
export function parseHandles(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[\s,;]+/)) {
    const h = raw.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "").toLowerCase();
    if (/^[a-z0-9._]{1,30}$/.test(h) && !out.includes(h)) out.push(h);
  }
  return out.slice(0, 10);
}

/** The watched coaches' best recent posts, each against that coach's own typical views (so a big account doesn't drown the rest). */
export function watchSummary(posts: WatchedPost[], handles: string[], now: Date, recentDays = 21, limit = 10): WatchSummary {
  const wanted = new Set(handles);
  const mine = posts.filter((p) => wanted.has(p.handle));
  const by = new Map<string, WatchedPost[]>();
  for (const p of mine) by.set(p.handle, [...(by.get(p.handle) ?? []), p]);
  const med = new Map<string, number>();
  for (const [h, list] of by) med.set(h, median(list.map((p) => p.views ?? p.likes ?? 0)));
  const cutoff = now.getTime() - recentDays * 86400000;
  const score = (p: WatchedPost) => {
    const m = med.get(p.handle) ?? 0;
    const v = p.views ?? p.likes ?? 0;
    return m > 0 ? v / m : 0;
  };
  const top = mine
    .filter((p) => p.posted_at && Date.parse(p.posted_at) >= cutoff)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map((p) => ({ ...p, multiple: (med.get(p.handle) ?? 0) > 0 ? Math.round(score(p) * 10) / 10 : null, hook: (p.caption ?? "").trim().split("\n")[0].slice(0, 120) || "(no caption)" }));
  return {
    handles: handles.map((h) => ({ handle: h, posts: by.get(h)?.length ?? 0, medianViews: med.get(h) ?? 0, followers: by.get(h)?.find((p) => p.followers)?.followers ?? null })),
    top,
    lastFetched: mine.reduce<string | null>((m, p) => (!m || p.fetched_at > m ? p.fetched_at : m), null),
  };
}

export async function loadWatchedPosts(days = 45): Promise<WatchedPost[]> {
  const since = new Date(Date.now() - days * 86400000).toISOString();
  return db<WatchedPost[]>(`competitor_posts?select=*&posted_at=gte.${since}&order=posted_at.desc&limit=1000`);
}

/** For the AI: the watched coaches' standout posts as plain lines. */
export function watchForAi(s: WatchSummary): string {
  return s.top.map((p) => `- @${p.handle} | ${(p.posted_at ?? "").slice(0, 10)} | ${p.kind ?? "post"} | ${p.views ?? "?"} views${p.multiple ? ` (${p.multiple}x their typical)` : ""} | ${p.likes ?? "?"} likes | ${p.comments ?? "?"} comments | caption: ${JSON.stringify((p.caption ?? "").replace(/\s+/g, " ").slice(0, 300))}`).join("\n");
}
