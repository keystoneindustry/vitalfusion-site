import { NextResponse } from "next/server";
import { sourceLabel } from "@/lib/application";
import { cleanAttribution } from "@/lib/attribution";
import { challengeDetails, challengeEmail, coachChallengeEmail, hasStarted, validateChallengeLead } from "@/lib/challenge";
import { sendEmail } from "@/lib/email";
import { recordFunnelLead, withAttribution } from "@/lib/funnel";
import { sendResendEvent } from "@/lib/resend-events";

export const runtime = "nodejs";

// 90-Day Challenge sign-up. Only counts as received if Tyler's alert went out or the lead was saved, so nobody is
// told "you're on the list" and then lost.
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  // Honeypot: real people never fill the hidden "company" field.
  if (body && typeof body === "object" && (body as Record<string, unknown>).company) return NextResponse.json({ ok: true });

  const v = validateChallengeLead(body, true);
  if (!v.ok) return NextResponse.json({ error: "Please fix the highlighted fields.", errors: v.errors }, { status: 422 });
  const saved = withAttribution({ source: v.data.source, details: challengeDetails(v.data) as Record<string, unknown> }, body, sourceLabel);
  const lead = { ...v.data, source: saved.source ?? v.data.source };
  const attr = cleanAttribution((body as Record<string, unknown>).attr);

  const notifyTo = process.env.NOTIFY_EMAIL;
  const live = process.env.VERCEL_ENV === "production" && Boolean(process.env.FUNNEL_TOKEN); // recordFunnelLead does nothing otherwise
  const [funnel, coach] = await Promise.allSettled([
    recordFunnelLead("challenge", { email: lead.email, name: lead.name, source: lead.source, details: saved.details }),
    notifyTo ? sendEmail({ to: notifyTo, replyTo: lead.email, ...coachChallengeEmail(lead, attr?.ad || attr?.campaign || "") }) : Promise.reject(new Error("NOTIFY_EMAIL is not set")),
  ]);
  if (funnel.status === "rejected") console.error("Challenge: funnel save failed:", funnel.reason);
  if (coach.status === "rejected") console.error("Challenge: coach email failed:", coach.reason);
  if (coach.status === "rejected" && !(live && funnel.status === "fulfilled")) {
    return NextResponse.json({ error: "Something went wrong on my end. Please try again in a minute." }, { status: 502 });
  }

  const from = process.env.FROM_EMAIL || "";
  const day = new Date().toISOString().slice(0, 10);
  const extras = await Promise.allSettled([
    from && !from.includes("resend.dev")
      ? sendEmail({ to: lead.email, replyTo: notifyTo, idempotencyKey: `challenge-${lead.email}-${day}`, ...challengeEmail(lead, hasStarted()) })
      : Promise.resolve("skipped"),
    // Tyler is talking to them personally now: stop any freebie follow-ups that push the coaching application.
    sendResendEvent("coaching.applied", lead.email),
  ]);
  for (const e of extras) if (e.status === "rejected") console.error("Challenge: follow-on failed:", e.reason);
  return NextResponse.json({ ok: true });
}
