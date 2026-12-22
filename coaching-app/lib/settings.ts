import { db } from "./supabase";

export const SETTING_KEYS = ["welcome_video_url", "kickoff_link", "checkin_link", "default_weighin_days", "default_photo_every_weeks", "checkin_email", "precall_video_url", "goal_revenue", "goal_clients", "goal_leads", "watch_handles", "weekly_email", "challenge_price", "challenge_plan_total", "challenge_plan_payments", "challenge_pay_url", "challenge_plan_url"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

const DEFAULTS: Record<SettingKey, string> = {
  welcome_video_url: "",
  kickoff_link: "https://cal.com/tyler-kendrick-rb0c8a/kick-off-call",
  checkin_link: "https://cal.com/tyler-kendrick-rb0c8a/check-in-call",
  default_weighin_days: "1,3,5",
  default_photo_every_weeks: "1",
  checkin_email: "tyler@vitalfusioncoaching.com",
  precall_video_url: "",
  // Monthly goals (empty = not set), the Instagram handles to watch (one per line), and the Monday summary email.
  goal_revenue: "",
  goal_clients: "",
  goal_leads: "",
  watch_handles: "",
  weekly_email: "on",
  // The 90 Day Challenge tab: prices to fill in for new people, and the Commas payment links shown after they sign.
  challenge_price: "",
  challenge_plan_total: "",
  challenge_plan_payments: "",
  challenge_pay_url: "",
  challenge_plan_url: "",
};

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await db<{ key: string; value: string }[]>("app_settings?select=key,value");
  const out = { ...DEFAULTS };
  for (const r of rows) if ((SETTING_KEYS as readonly string[]).includes(r.key)) out[r.key as SettingKey] = r.value ?? "";
  return out;
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  await db(`app_settings?on_conflict=key`, {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: { key, value, updated_at: new Date().toISOString() },
  });
}


/**
 * Turns a YouTube, Vimeo or Loom link into an embeddable player address.
 * Returns null for anything else (the app then shows a plain link).
 */
export function videoEmbedUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1` : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = u.searchParams.get("v") || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1` : null;
  }
  if (host === "vimeo.com") {
    const id = u.pathname.match(/^\/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (host === "loom.com") {
    const id = u.pathname.match(/^\/(?:share|embed)\/([a-zA-Z0-9]+)/)?.[1];
    return id ? `https://www.loom.com/embed/${id}` : null;
  }
  return null;
}

/** The YouTube video id in a youtube.com / youtu.be / shorts link, or null. */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch {}
  return null;
}
