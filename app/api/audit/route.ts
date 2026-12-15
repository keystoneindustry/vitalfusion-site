import { NextResponse } from "next/server";
import { AUDIT, auditEmail, coachAuditEmail, scoreAudit, sequencePayload, validateAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { sendResendEvent } from "@/lib/resend-events";
import { recordFunnelLead, withAttribution } from "@/lib/funnel";
import { sourceLabel } from "@/lib/application";

export const runtime = "nodejs";

// Physique Audit submission (/audit). The browser works out and shows the results itself, so nothing
// here can hide them. This route: emails them their results, starts the follow-up emails (Resend
// Automation on `physique_audit.completed`, personalized by their bottleneck), saves the lead for the
// dashboard and tells the coach.
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  // Honeypot: real people never fill the hidden "company" field.
  if (body && typeof body === "object" && (body as Record<string, unknown>).company) {
    return NextResponse.json({ ok: true });
  }

  const v = validateAudit(body);
  if (!v.ok) return NextResponse.json({ error: "Please fix the highlighted fields.", errors: v.errors }, { status: 422 });
  const lead = v.data;
  const r = scoreAudit(lead);

  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const siteUrl = process.env.SITE_URL || (prod ? `https://${prod}` : new URL(req.url).origin);
  const from = process.env.FROM_EMAIL || "";
  const canEmailLead = from !== "" && !from.includes("resend.dev");
  const notifyTo = process.env.NOTIFY_EMAIL;
  const day = new Date().toISOString().slice(0, 10);

  const [delivery, sequence, funnel, coach] = await Promise.allSettled([
    canEmailLead
      ? sendEmail({ to: lead.email, replyTo: notifyTo, idempotencyKey: `audit-${lead.email}-${day}`, ...auditEmail(lead, r, siteUrl) })
      : Promise.resolve("skipped"),
    // Follow-ups on day 2, 4, 7, 10 and 14 (templates and timing live in Resend).
    sendResendEvent(AUDIT.event, lead.email, sequencePayload(lead, r)),
    // Saved for the dashboard's conversion tracking (lead → application → client).
    recordFunnelLead(
      "physique_audit",
      withAttribution({ email: lead.email, name: lead.name, source: lead.source, details: { score: r.score, bottleneck: r.bottleneck, goal: lead.goal } }, body, sourceLabel),
    ),
    notifyTo ? sendEmail({ to: notifyTo, replyTo: lead.email, idempotencyKey: `audit-coach-${lead.email}-${day}`, ...coachAuditEmail(lead, r) }) : Promise.resolve("skipped"),
  ]);
  if (delivery.status === "rejected") console.error("Audit: results email failed:", delivery.reason);
  if (sequence.status === "rejected") console.error("Audit: sequence event failed:", sequence.reason);
  if (funnel.status === "rejected") console.error("Audit: funnel save failed:", funnel.reason);
  if (coach.status === "rejected") console.error("Audit: coach email failed:", coach.reason);

  const emailed = canEmailLead && delivery.status === "fulfilled";
  return NextResponse.json({ ok: true, emailed });
}
