import { NextResponse } from "next/server";
import { STEPS, cleanPartial, sourceLabel } from "@/lib/application";
import { cancelEmail, coachEmail, sendEmail } from "@/lib/email";
import { getDraft, isDraftId, markDraft, saveDraft } from "@/lib/drafts";
import { recordFunnelLead, withAttribution } from "@/lib/funnel";
import { sendResendEvent } from "@/lib/resend-events";

export const runtime = "nodejs";

// Partial leads. The application form calls this after the first screen (name + email) and after every
// screen after that. It saves the answers so far (lib/drafts.ts), and:
//  - the first time: saves an "application_partial" lead for the dashboard/CRM and sends `application.started`
//    to Resend, which starts the "finish your application" emails (3 hours, then 2 days; stopped by coaching.applied);
//  - every time: re-schedules the "Partial application" alert to the coach for PARTIAL_ALERT_MINUTES after their
//    latest answer. /api/apply cancels it when they finish, so the coach only hears about people who stop.
const PARTIAL_ALERT_MINUTES = 30;

function siteUrlFor(req: Request): string {
  // Preview deployments link back to themselves so the resume link can be tested before going live.
  if (process.env.VERCEL_ENV !== "production") return new URL(req.url).origin;
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.SITE_URL || (prod ? `https://${prod}` : new URL(req.url).origin)).replace(/\/$/, "");
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body?.company) return NextResponse.json({ ok: true }); // honeypot

  const a = cleanPartial(body);
  if (!a) return NextResponse.json({ error: "Name and email are needed." }, { status: 422 });
  const step = Math.max(0, Math.min(Number(body.step) | 0, STEPS.length - 1));
  const prevId = isDraftId(body.draftId) ? body.draftId : null;

  let id: string | null = null;
  try {
    id = await saveDraft(prevId, a, step);
  } catch (e) {
    console.error("Draft save failed:", e);
  }
  const isNew = Boolean(id) && id !== prevId;
  const draft = id && !isNew ? await getDraft(id).catch(() => null) : null;
  if (draft?.completed) return NextResponse.json({ ok: true, draftId: id });

  const resumeUrl = id ? `${siteUrlFor(req)}/apply?resume=${id}` : `${siteUrlFor(req)}/apply`;
  const first = a.fullName.split(/\s+/)[0];
  const tasks: Promise<unknown>[] = [];

  if (isNew || !prevId) {
    tasks.push(
      recordFunnelLead(
        "application_partial",
        withAttribution({ email: a.email, name: a.fullName, source: a.source ?? "Main Website", details: { draft_id: id } }, body, sourceLabel),
      ).catch((e) => console.error("Partial funnel save failed:", e)),
      sendResendEvent("application.started", a.email, { first_name: first, resume_url: resumeUrl }).catch((e) =>
        console.error("application.started event failed:", e),
      ),
    );
  }

  const notifyTo = process.env.NOTIFY_EMAIL;
  if (notifyTo && id) {
    tasks.push(
      (async () => {
        if (draft?.coach_alert_id) await cancelEmail(draft.coach_alert_id).catch((e) => console.error("Cancel alert failed:", e));
        let alertId = "";
        await sendEmail({
          to: notifyTo,
          replyTo: a.email,
          scheduledAt: new Date(Date.now() + PARTIAL_ALERT_MINUTES * 60_000).toISOString(),
          onId: (x) => (alertId = x),
          ...coachEmail(a, { stepReached: step, totalSteps: STEPS.length, resumeUrl }),
        });
        if (alertId) await markDraft(id!, { coachAlertId: alertId });
      })().catch((e) => console.error("Partial alert failed:", e)),
    );
  }

  await Promise.all(tasks);
  return NextResponse.json({ ok: true, draftId: id });
}

// Resume link: /apply?resume=<id> asks for the saved answers.
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!isDraftId(id)) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const d = await getDraft(id).catch(() => null);
  if (!d || d.completed) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ draftId: d.id, step: d.step, source: d.source, answers: d.answers }, { headers: { "Cache-Control": "no-store" } });
}
