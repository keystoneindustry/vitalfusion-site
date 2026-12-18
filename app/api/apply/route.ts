import { NextResponse } from "next/server";
import { goalText, validateApplication } from "@/lib/application";
import { applicantEmail, cancelEmail, coachEmail, sendEmail } from "@/lib/email";
import { getDraft, isDraftId, markDraft } from "@/lib/drafts";
import { saveApplication } from "@/lib/store";
import { sendResendEvent } from "@/lib/resend-events";
import { recordFunnelLead, withAttribution } from "@/lib/funnel";
import { sourceLabel } from "@/lib/application";
import { videoFunnelOn } from "@/lib/video-funnel";
import { site } from "@/content/site";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real people never see or fill the "company" field; bots do.
  // Pretend success so the bot moves on.
  if (body && typeof body === "object" && (body as Record<string, unknown>).company) {
    return NextResponse.json({ ok: true });
  }

  const result = validateApplication(body);
  if (!result.ok) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors: result.errors }, { status: 422 });
  }
  const app = result.data;
  // Video funnel (the stand-alone /apply form, once it's switched on): they go on to book a call unless they said "No" to investing.
  const toBooking = videoFunnelOn && (body as Record<string, unknown>).funnel === true && app.invest !== "no";
  const bookUrl = `https://cal.com/${site.bookCall.calLink}`;

  const notifyTo = process.env.NOTIFY_EMAIL;
  if (!notifyTo) {
    console.error("NOTIFY_EMAIL is not set");
    return NextResponse.json({ error: "Applications are temporarily unavailable." }, { status: 500 });
  }

  // Save and notify in parallel. The application only counts as received if at
  // least one of them succeeds, so a lead is never silently lost.
  const [saved, emailed, funnel] = await Promise.allSettled([
    saveApplication(app),
    sendEmail({ to: notifyTo, replyTo: app.email, ...coachEmail(app) }),
    // Saved for the dashboard's conversion tracking (lead → application → client).
    // Phone, Instagram and goal go along so the coach portal's CRM can show them next to the lead.
    recordFunnelLead("application", withAttribution({
      email: app.email,
      name: app.fullName,
      source: app.source,
      details: { phone: app.phone, ...(app.instagram ? { instagram: app.instagram } : {}), goal: goalText(app.goal, app.goalDetails).slice(0, 140), invest: app.invest },
    }, body, sourceLabel)),
  ]);
  if (funnel.status === "rejected") console.error("Funnel save failed:", funnel.reason);
  if (saved.status === "rejected") console.error("Save failed:", saved.reason);
  if (emailed.status === "rejected") console.error("Notify email failed:", emailed.reason);

  const storageOn = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  const received = emailed.status === "fulfilled" || (storageOn && saved.status === "fulfilled");
  if (!received) {
    return NextResponse.json(
      { error: "Something went wrong sending your application. Please try again in a minute." },
      { status: 502 },
    );
  }

  // Resend's test sender (onboarding@resend.dev) can only email you, so the
  // applicant email turns on once FROM_EMAIL uses your verified domain.
  const from = process.env.FROM_EMAIL || "";
  const canEmailApplicants = from !== "" && !from.includes("resend.dev");
  if (canEmailApplicants && process.env.SEND_APPLICANT_CONFIRMATION !== "false") {
    // Links in the email must use the public address. The per-deployment
    // *.vercel.app address is behind Vercel's login (Deployment Protection).
    const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const siteUrl = process.env.SITE_URL || (prod ? `https://${prod}` : new URL(req.url).origin);
    await sendEmail({ to: app.email, replyTo: process.env.NOTIFY_EMAIL, ...applicantEmail(app, { siteUrl, ...(toBooking ? { bookUrl } : {}) }) }).catch((e) =>
      console.error("Applicant confirmation failed:", e),
    );
  }

  // Finished: mark the partial draft done and cancel the scheduled "partial application" alert to the coach.
  const draftId = (body as Record<string, unknown>).draftId;
  if (isDraftId(draftId)) {
    try {
      const d = await getDraft(draftId);
      if (d?.coach_alert_id) await cancelEmail(d.coach_alert_id);
      await markDraft(draftId, { completed: true });
    } catch (e) {
      console.error("Draft finish failed:", e);
    }
  }

  // Stops the macro-quiz follow-up emails (and the "finish your application" emails) for anyone who applies.
  await sendResendEvent("coaching.applied", app.email).catch((e) => console.error("Applied event failed:", e));

  // Starts the "book your call" reminders (1 hour, then 1 day). `strategy_call.booked` stops them
  // (sent by /api/call-booked from the booking page and by /api/cal/booked from Cal.com).
  if (toBooking) {
    await sendResendEvent("strategy_call.invited", app.email, { first_name: app.fullName.split(/\s+/)[0] }).catch((e) =>
      console.error("Call invited event failed:", e),
    );
  }

  return NextResponse.json({ ok: true });
}
