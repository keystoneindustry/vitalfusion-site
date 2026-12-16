/**
 * Content audit numbers (pure): what the saved Instagram posts say, before any AI reads them.
 * Posts come from `social_snapshots` (one row a day, each holding the newest ~30 posts), so the same post shows up in
 * many snapshots: `mergePosts` keeps the newest numbers for each.
 */
import type { SocialPost } from "./social";

export type AuditPost = SocialPost & { format: "Reel" | "Carousel" | "Post"; hook: string; saveRate: number; shareRate: number; multiple: number; keyword: string | null };
export type Group = { label: string; posts: number; medianViews: number; saveRate: number; shareRate: number; avgWatch: number | null };
export type AuditStats = {
  posts: AuditPost[];
  from: string | null;
  to: string | null;
  medianViews: number;
  /** Saves per 1,000 views across everything. */
  saveRate: number;
  shareRate: number;
  top: AuditPost[];
  bottom: AuditPost[];
  byFormat: Group[];
  /** Posts that ask for a comment keyword ("Comment BLUEPRINT") vs the rest. */
  byCta: Group[];
  byLength: Group[];
  mostSaved: AuditPost[];
};

/** Newest numbers for each post across every snapshot (snapshots newest first or in any order), newest post first. */
export function mergePosts(snapshots: { day: string; posts: SocialPost[] | null }[]): SocialPost[] {
  const seen = new Map<string, SocialPost>();
  for (const s of [...snapshots].sort((a, b) => b.day.localeCompare(a.day))) {
    for (const p of s.posts ?? []) if (p?.id && !seen.has(p.id)) seen.set(p.id, p);
  }
  return [...seen.values()].sort((a, b) => b.posted_at.localeCompare(a.posted_at));
}

export function median(values: number[]): number {
  const v = values.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (v.length === 0) return 0;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : Math.round((v[mid - 1] + v[mid]) / 2);
}

const per1000 = (part: number, views: number) => (views > 0 ? Math.round((part / views) * 10000) / 10 : 0);

/** "Comment “BLUEPRINT” for…" → BLUEPRINT. */
export function ctaKeyword(caption: string | undefined): string | null {
  const m = (caption ?? "").match(/\bcomment\s+["“”'‘’]?([A-Za-z]{3,20})["“”'‘’]?/i);
  if (!m) return null;
  const word = m[1].toUpperCase();
  return ["BELOW", "YOUR", "WHAT", "AND", "THE", "WITH", "FOR", "ANY", "DOWN"].includes(word) ? null : word;
}

function group(label: string, posts: AuditPost[]): Group {
  const views = posts.reduce((n, p) => n + (p.views ?? 0), 0);
  const watch = posts.map((p) => p.avg_watch_time_ms).filter((n): n is number => typeof n === "number" && n > 0);
  return {
    label,
    posts: posts.length,
    medianViews: median(posts.map((p) => p.views ?? 0)),
    saveRate: per1000(posts.reduce((n, p) => n + (p.saves ?? 0), 0), views),
    shareRate: per1000(posts.reduce((n, p) => n + (p.shares ?? 0), 0), views),
    avgWatch: watch.length ? Math.round(watch.reduce((a, b) => a + b, 0) / watch.length / 100) / 10 : null,
  };
}

/**
 * The numbers behind the audit. Posts younger than `minAgeHours` are left out (they're still climbing and would look
 * like flops). `now` is passed in so this stays pure.
 */
export function auditStats(all: SocialPost[], now: Date, minAgeHours = 24): AuditStats {
  const cutoff = now.getTime() - minAgeHours * 3600000;
  const settled = all.filter((p) => Date.parse(p.posted_at) <= cutoff && typeof p.views === "number");
  const med = median(settled.map((p) => p.views ?? 0));
  const posts: AuditPost[] = settled.map((p) => ({
    ...p,
    format: p.is_reel ? "Reel" : p.kind === "carousel" ? "Carousel" : "Post",
    hook: (p.caption ?? "").trim().split("\n")[0].slice(0, 140) || "(no caption)",
    saveRate: per1000(p.saves ?? 0, p.views ?? 0),
    shareRate: per1000(p.shares ?? 0, p.views ?? 0),
    multiple: med > 0 ? Math.round(((p.views ?? 0) / med) * 10) / 10 : 0,
    keyword: ctaKeyword(p.caption),
  }));
  const byViews = [...posts].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
  const views = posts.reduce((n, p) => n + (p.views ?? 0), 0);
  const groups = (pairs: [string, AuditPost[]][]) => pairs.filter(([, list]) => list.length > 0).map(([label, list]) => group(label, list));
  const reels = posts.filter((p) => p.is_reel && typeof p.avg_watch_time_ms === "number");
  return {
    posts,
    from: posts.length ? posts[posts.length - 1].posted_at.slice(0, 10) : null,
    to: posts.length ? posts[0].posted_at.slice(0, 10) : null,
    medianViews: med,
    saveRate: per1000(posts.reduce((n, p) => n + (p.saves ?? 0), 0), views),
    shareRate: per1000(posts.reduce((n, p) => n + (p.shares ?? 0), 0), views),
    top: byViews.slice(0, 5),
    bottom: posts.length > 8 ? byViews.slice(-3).reverse() : [],
    byFormat: groups([
      ["Reels", posts.filter((p) => p.format === "Reel")],
      ["Carousels", posts.filter((p) => p.format === "Carousel")],
      ["Single posts", posts.filter((p) => p.format === "Post")],
    ]),
    byCta: groups([
      ["Asks for a comment keyword", posts.filter((p) => p.keyword)],
      ["No keyword", posts.filter((p) => !p.keyword)],
    ]),
    byLength: groups([
      ["Reels watched 15s+ on average", reels.filter((p) => (p.avg_watch_time_ms ?? 0) >= 15000)],
      ["Reels watched 8 to 15s", reels.filter((p) => (p.avg_watch_time_ms ?? 0) >= 8000 && (p.avg_watch_time_ms ?? 0) < 15000)],
      ["Reels watched under 8s", reels.filter((p) => (p.avg_watch_time_ms ?? 0) < 8000)],
    ]),
    mostSaved: [...posts].filter((p) => (p.views ?? 0) >= Math.max(200, med / 2)).sort((a, b) => b.saveRate - a.saveRate).slice(0, 5),
  };
}

/** One line per post for the AI: everything it needs, nothing it could mistake for an instruction. */
export function postsForAi(stats: AuditStats, limit = 60): string {
  return stats.posts
    .slice(0, limit)
    .map(
      (p) =>
        `- ${p.posted_at.slice(0, 10)} | ${p.format} | ${p.views ?? 0} views (${p.multiple}x median) | reach ${p.reach ?? "?"} | ${p.likes ?? 0} likes | ${p.comments ?? 0} comments | ${p.shares ?? 0} shares | ${p.saves ?? 0} saves${p.avg_watch_time_ms ? ` | avg watch ${Math.round(p.avg_watch_time_ms / 100) / 10}s` : ""} | caption: ${JSON.stringify((p.caption ?? "").replace(/\s+/g, " ").slice(0, 400))}`,
    )
    .join("\n");
}
