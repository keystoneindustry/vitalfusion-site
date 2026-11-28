/**
 * Pre-call video email: about 4 hours before each strategy session booked in Cal.com, the person who booked gets an
 * email with the time (in their time zone) and the pre-call video (coach Settings → pre-call video link). Runs from the
 * hourly reminders job. Each booking is claimed in `precall_emails` before sending, so nobody gets it twice.
 */
import { loadUpcomingCalls, type Call } from "./cal";
import { precallEmail, sendEmail } from "./email";
import { env } from "./env";
import { getSettings } from "./settings";
import { db } from "./supabase";

/** Which Cal.com events get the email: strategy sessions (titles like "Strategy Session between Tyler … and …"). */
export function isStrategyCall(title: string): boolean {
  return /strateg/i.test(title);
}

const MIN_AHEAD_MS = 30 * 60 * 1000; // don't send if the call is under 30 minutes away
const MAX_AHEAD_MS = 4.5 * 60 * 60 * 1000; // the job runs hourly, so this sends 3.5–4.5 hours before

/** Pure: the calls whose reminder is due now (strategy sessions starting in 30 min to 4.5 h, with an email). */
export function duePrecalls(calls: Call[], now: Date): Call[] {
  return calls.filter((c) => {
    if (!c.email || !isStrategyCall(c.title)) return false;
    const ahead = Date.parse(c.start) - now.getTime();
    return ahead > MIN_AHEAD_MS && ahead <= MAX_AHEAD_MS;
  });
}

export function firstName(who: string): string {
  const f = who.trim().split(/\s+/)[0] ?? "";
  return f && !f.includes("@") ? f.charAt(0).toUpperCase() + f.slice(1) : "there";
}

export type PrecallResult = { checked: number; due: number; sent: string[]; skipped?: string; errors: number };

export async function sendPrecallEmails(now: Date = new Date()): Promise<PrecallResult> {
  const settings = await getSettings();
  if (!settings.precall_video_url) return { checked: 0, due: 0, sent: [], skipped: "no pre-call video link set", errors: 0 };
  const upcoming = await loadUpcomingCalls(now);
  if (!upcoming.connected) return { checked: 0, due: 0, sent: [], skipped: "Cal.com not connected", errors: 0 };
  if (upcoming.error) return { checked: 0, due: 0, sent: [], skipped: `Cal.com read failed: ${upcoming.error}`, errors: 1 };
  const due = duePrecalls(upcoming.calls, now);
  const result: PrecallResult = { checked: upcoming.calls.length, due: due.length, sent: [], errors: 0 };
  const coach = env.coachEmails()[0];

  for (const c of due) {
    // Claim the booking first: if another run already has it, skip.
    const claimed = await db<{ booking_uid: string }[]>("precall_emails?on_conflict=booking_uid", {
      method: "POST",
      prefer: "resolution=ignore-duplicates,return=representation",
      body: { booking_uid: c.uid, email: c.email, call_start: c.start, title: c.title },
    }).catch(() => []);
    if (claimed.length === 0) continue;
    try {
      await sendEmail({
        to: c.email!,
        replyTo: coach,
        idempotencyKey: `precall-${c.uid}`,
        ...precallEmail({ firstName: firstName(c.who), start: c.start, timeZone: c.timeZone, videoUrl: settings.precall_video_url, joinUrl: c.link, title: c.title }),
      });
      await db(`precall_emails?booking_uid=eq.${encodeURIComponent(c.uid)}`, { method: "PATCH", prefer: "return=minimal", body: { status: "sent" } });
      result.sent.push(firstName(c.who));
    } catch (err) {
      result.errors++;
      console.error("Pre-call email failed", err);
      await db(`precall_emails?booking_uid=eq.${encodeURIComponent(c.uid)}`, {
        method: "PATCH",
        prefer: "return=minimal",
        body: { status: "failed", error: err instanceof Error ? err.message.slice(0, 300) : "send failed" },
      }).catch(() => undefined);
    }
  }
  return result;
}
