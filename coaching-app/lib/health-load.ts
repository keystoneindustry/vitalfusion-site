/** Gathers what the connections check needs. Home already has most of it; the rest are small reads. Never throws. */
import { aiConfigured } from "./ai";
import type { CallsResult } from "./cal";
import { parseHandles } from "./competitors";
import { driveConfigured, pingDrive } from "./drive";
import { healthRows, type HealthRow } from "./health";
import { lastSync, resendReadConfigured } from "./resend-read";
import type { RevenueResult } from "./revenue";
import type { getSettings } from "./settings";

type Settings = Awaited<ReturnType<typeof getSettings>>;
import { db } from "./supabase";

const latest = async (path: string, field: string): Promise<string | null> => {
  const rows = await db<Record<string, string>[]>(path).catch(() => []);
  return rows[0]?.[field] ?? null;
};

export async function loadHealth(have: { money: RevenueResult; schedule: CallsResult; snapshotAt: string | null; settings: Settings | null }): Promise<HealthRow[]> {
  const [resend, drive, aiLast, competitorAt, adDay, week] = await Promise.all([
    lastSync().catch(() => ({ at: null, note: null })),
    pingDrive(),
    latest("ai_usage?select=created_at&feature=in.(content_audit,content_trends,lead_message_draft)&order=created_at.desc&limit=1", "created_at"),
    latest("competitor_posts?select=fetched_at&order=fetched_at.desc&limit=1", "fetched_at"),
    latest("ad_spend?select=day&order=day.desc&limit=1", "day"),
    latest("weekly_email_log?select=week&order=week.desc&limit=1", "week"),
  ]);
  return healthRows({
    now: new Date(),
    stripe: have.money.stripe,
    commas: have.money.commas,
    cal: { connected: have.schedule.connected, error: have.schedule.error ?? null },
    resend: { configured: resendReadConfigured(), at: resend.at, note: resend.note },
    drive: { configured: driveConfigured(), ok: drive.ok, error: drive.error, challenge: drive.challenge },
    ai: { configured: aiConfigured(), lastUsed: aiLast },
    instagram: { fetchedAt: have.snapshotAt },
    competitors: { handles: parseHandles(have.settings?.watch_handles ?? "").length, fetchedAt: competitorAt },
    adSpend: { lastDay: adDay },
    weeklyEmail: { on: have.settings?.weekly_email !== "off", lastWeek: week },
  });
}
