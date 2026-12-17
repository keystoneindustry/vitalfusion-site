import { sendPrecallEmails } from "@/lib/precall";
import { after } from "next/server";
import { resendReadConfigured, syncResend } from "@/lib/resend-read";
import { runReminders, sendReminderNow } from "@/lib/reminders";
import { sendAtRiskDigest } from "@/lib/at-risk";
import { env } from "@/lib/env";
import { sendWeeklyEmail } from "@/lib/weekly";

/**
 * Hourly: sends the 8am / 7pm reminders for every client whose local time it is.
 * Called by Supabase pg_cron (or Vercel Cron) with "Authorization: Bearer <REMINDERS_SECRET or CRON_SECRET>".
 */

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = request.headers.get("authorization") ?? "";
  const ok = [process.env.REMINDERS_SECRET, process.env.CRON_SECRET].some((s) => s && auth === `Bearer ${s}`);
  if (!ok) return new Response("Unauthorized", { status: 401 });
  const url = new URL(request.url);
  const origin = env.appUrl() || url.origin;
  // ?client=<id>&test=morning|evening sends that client's reminder now (testing only).
  const test = url.searchParams.get("test");
  const clientId = url.searchParams.get("client");
  if ((test === "morning" || test === "evening") && clientId) return Response.json({ result: await sendReminderNow(clientId, test, origin) });
  const result = await runReminders(origin);
  // Once a day (9am Eastern): email Tyler the clients who've gone quiet.
  const atRisk = await sendAtRiskDigest(origin).catch((err) => {
    console.error("At-risk digest failed", err);
    return { sent: false, clients: 0 };
  });
  // Strategy sessions starting in ~4 hours: send the pre-call video email.
  const precall = await sendPrecallEmails().catch((err) => {
    console.error("Pre-call emails failed", err);
    return { error: true };
  });
  // Monday morning: Tyler's weekly summary (sent once).
  const weekly = await sendWeeklyEmail(origin).catch((err) => {
    console.error("Weekly email failed", err);
    return { sent: false, reason: "error" };
  });
  // Keep the Lead magnets numbers fresh even when nobody opens the tab.
  if (resendReadConfigured()) after(() => syncResend().then(() => undefined));
  return Response.json({ ...result, atRisk, precall, weekly });
}
