"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { precallEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { getSettings, setSetting } from "@/lib/settings";

export type PrecallState = { saved?: boolean; error?: string };

/** Saves the strategy session pre-call video link (empty turns the email off). */
export async function savePrecallVideoAction(_prev: PrecallState, form: FormData): Promise<PrecallState> {
  await requireCoach("/coach/business");
  const url = String(form.get("precall_video_url") ?? "").trim().slice(0, 500);
  if (url) {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
    } catch {
      return { error: "That link isn't a web address." };
    }
  }
  await setSetting("precall_video_url", url);
  revalidatePath("/coach/business");
  return { saved: true };
}

/** Sends the reminder to the coach, filled in with a sample call 4 hours from now. */
export async function sendPrecallTestAction(): Promise<{ ok: boolean; message: string }> {
  await requireCoach("/coach/business");
  const settings = await getSettings();
  if (!settings.precall_video_url) return { ok: false, message: "Add the video link and save first." };
  const to = env.coachEmails()[0];
  if (!to) return { ok: false, message: "No coach email set up." };
  const email = precallEmail({ firstName: "Tyler", start: new Date(Date.now() + 4 * 3600000).toISOString(), timeZone: "America/New_York", videoUrl: settings.precall_video_url, joinUrl: null, title: "Strategy Session" });
  try {
    await sendEmail({ to, replyTo: to, ...email, subject: `[TEST] ${email.subject}` });
  } catch (err) {
    console.error("Pre-call test email failed", err);
    return { ok: false, message: "The test email didn't send. Try again." };
  }
  return { ok: true, message: `Test sent to ${to}` };
}
