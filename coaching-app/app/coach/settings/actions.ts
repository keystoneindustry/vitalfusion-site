"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { getSettings, setSetting, SETTING_KEYS } from "@/lib/settings";
import { precallEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { parseDays } from "@/lib/calendar";

export type SettingsState = { saved?: boolean; error?: string };

function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export async function saveSettingsAction(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireCoach("/coach/settings");
  const values: Record<string, string> = {};
  for (const key of SETTING_KEYS) values[key] = String(form.get(key) || "").trim().slice(0, 500);
  values.default_weighin_days = parseDays(form.getAll("default_weighin_days").map(String)).join(",");
  const every = parseInt(values.default_photo_every_weeks, 10);
  values.default_photo_every_weeks = String(Number.isFinite(every) && every >= 1 && every <= 8 ? every : 1);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.checkin_email)) return { error: "The check-in email address doesn't look right." };

  if (values.welcome_video_url && !isHttpUrl(values.welcome_video_url)) return { error: "The welcome video link isn't a web address." };
  if (values.precall_video_url && !isHttpUrl(values.precall_video_url)) return { error: "The pre-call video link isn't a web address." };
  if (!isHttpUrl(values.kickoff_link) || !isHttpUrl(values.checkin_link)) return { error: "Both booking links need to be web addresses." };

  for (const key of SETTING_KEYS) await setSetting(key, values[key]);
  revalidatePath("/coach/settings");
  return { saved: true };
}

/** Sends the strategy session reminder to the coach, filled in with a sample call 4 hours from now. */
export async function sendPrecallTestAction(): Promise<{ ok: boolean; message: string }> {
  await requireCoach("/coach/settings");
  const settings = await getSettings();
  if (!settings.precall_video_url) return { ok: false, message: "Add the pre-call video link and save first." };
  const to = env.coachEmails()[0];
  if (!to) return { ok: false, message: "No coach email set up." };
  try {
    await sendEmail({
      to,
      replyTo: to,
      ...precallEmail({ firstName: "Tyler", start: new Date(Date.now() + 4 * 3600000).toISOString(), timeZone: "America/New_York", videoUrl: settings.precall_video_url, joinUrl: null, title: "Strategy Session" }),
      subject: `[TEST] ${precallEmail({ firstName: "Tyler", start: new Date(Date.now() + 4 * 3600000).toISOString(), timeZone: "America/New_York", videoUrl: settings.precall_video_url, joinUrl: null, title: "Strategy Session" }).subject}`,
    });
  } catch (err) {
    console.error("Pre-call test email failed", err);
    return { ok: false, message: "The test email didn't send. Try again." };
  }
  return { ok: true, message: `Test sent to ${to}` };
}
