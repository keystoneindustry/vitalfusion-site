import { site } from "../content/site";
import { FITNESS_LEVELS, INVEST_OPTIONS, QUESTIONS, goalText, isHandle, labelFor, obstaclesText, type Application, type PartialApplication } from "./application";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const SHORT_LEVEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function row(label: string, value: string): string {
  return `<p style="margin:0 0 8px"><strong style="color:#fff">${esc(label)}:</strong> ${value}</p>`;
}

function section(emoji: string, title: string, body: string): string {
  return `
  <h2 style="margin:28px 0 10px;font-size:18px;color:#6fa3c8">${emoji} ${esc(title)}</h2>
  <div style="background:#1b1d22;border-left:4px solid #6fa3c8;border-radius:8px;padding:16px 18px;color:#e6e6e6;font-size:15px;line-height:1.5">${body}</div>`;
}

/**
 * Notification email sent to the coach. `partial` = they stopped partway (sent by the scheduled partial-lead alert):
 * same layout, marked "Partial", with "—" for questions they didn't reach and how far they got.
 */
export function coachEmail(
  a: Application | PartialApplication,
  partial?: { stepReached: number; totalSteps: number; resumeUrl?: string },
): { subject: string; html: string; text: string } {
  const v = (x: string | undefined) => (x && x.trim() ? x : "—");
  const level = a.fitnessLevel ? SHORT_LEVEL[a.fitnessLevel] ?? a.fitnessLevel : "";
  const obstacles = a.obstacles?.length ? obstaclesText(a.obstacles, a.otherObstacle ?? "") : "";
  const goal = a.goal ? goalText(a.goal, a.goalDetails ?? "") : "";
  const phone = a.phone ?? "";
  const phoneHref = phone.replace(/[^\d+]/g, "");
  // Instagram or Facebook: a plain handle gets an Instagram link, a pasted link opens as is, a name is shown as text.
  const ig = a.instagram ?? "";
  const igHandle = ig && isHandle(ig) ? ig.replace(/^@/, "") : "";
  const socialUrl = igHandle
    ? `https://instagram.com/${igHandle}`
    : /^(https?:\/\/)?([\w-]+\.)*(facebook|fb|instagram)\.com\/\S+$/i.test(ig)
      ? (/^https?:\/\//i.test(ig) ? ig : `https://${ig}`)
      : "";
  // Short version of their answer to the "are you in a position to invest" question.
  const invest = a.invest ? ({ yes: "Yes", maybe: "Maybe (wants to understand more first)", no: "No, not right now" } as Record<string, string>)[a.invest] ?? labelFor(INVEST_OPTIONS, a.invest) : "";
  const source = a.source || "Main Website";
  const title = partial ? "⏳ Partial Coaching Application" : "💪 New Coaching Application";
  // One-tap actions for Tyler: text them, and open their row in the coach portal's CRM.
  const crmUrl = `https://app.vitalfusioncoaching.com/coach/crm?q=${encodeURIComponent(a.email)}`;
  const btn = (label: string, href: string, primary = false) =>
    `<a href="${esc(href)}" style="display:inline-block;margin:0 6px 8px 0;padding:11px 18px;border-radius:10px;font-weight:700;font-size:15px;text-decoration:none;${primary ? "background:#6a9fc6;color:#0b1520" : "background:#33363d;color:#ffffff"}">${label}</a>`;
  const actions = `<p style="margin:20px 0 0">${phoneHref ? btn("Text them", `sms:${phoneHref}`, true) : ""}${btn("Open in CRM", crmUrl, !phoneHref)}${igHandle ? btn("Instagram", `https://instagram.com/${igHandle}`) : ""}</p>`;
  const progress = partial ? `Stopped at question ${Math.min(partial.stepReached + 1, partial.totalSteps)} of ${partial.totalSteps}` : "";

  const html = `<!doctype html><html><body style="margin:0;background:#111;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:24px 12px">
  <div style="border-radius:16px 16px 0 0;padding:32px 24px;text-align:center;background:${partial ? "linear-gradient(135deg,#8a8f99,#b9c8bd 55%,#f6e0a8)" : "linear-gradient(135deg,#6a9fc6,#b9c8bd 55%,#f6e0a8)"}">
    <h1 style="margin:0;font-size:30px;line-height:1.15;color:#1a1a1a">${title}</h1>
    <p style="margin:10px 0 16px;color:#222;font-size:16px">Vital Fusion Coaching</p>
    ${partial ? `<span style="display:inline-block;background:#b3261e;color:#fff;font-weight:700;border-radius:999px;padding:8px 18px;font-size:14px;margin:0 4px 8px">PARTIAL · ${esc(progress)}</span><br>` : ""}
    <span style="display:inline-block;background:#3a2c0b;color:#fff;font-weight:700;border-radius:999px;padding:8px 18px;font-size:14px">📍 Source: ${esc(source)}</span>
  </div>
  <div style="background:#26282d;border-radius:0 0 16px 16px;padding:8px 24px 28px">
    ${partial ? `<p style="margin:20px 0 0;color:#e6e6e6;font-size:15px;line-height:1.5">They started the application but didn't finish it. They'll get a reminder email 3 hours after they started, and another 2 days later.</p>` : ""}
    ${actions}
    ${section(
      "👤",
      "Personal Information",
      row("Name", esc(a.fullName)) +
        row("Email", `<a href="mailto:${esc(a.email)}" style="color:#7fb2ff">${esc(a.email)}</a>`) +
        row("Phone", phone ? `<a href="tel:${esc(phoneHref)}" style="color:#7fb2ff">${esc(phone)}</a>` : "—") +
        row("Instagram / Facebook", socialUrl ? `<a href="${esc(socialUrl)}" style="color:#7fb2ff">${esc(ig)}</a>` : esc(v(ig))) +
        row("Age Range", esc(v(a.ageRange))),
    )}
    ${section("🎯", "Fitness Profile", row("Fitness Level", esc(v(level))) + row("Main Goal", esc(v(goal)).replace(/\n/g, "<br>")) + row("What's Gotten in the Way", esc(v(obstacles))) + row("Willing to Invest Now", esc(v(invest))))}
    ${section("🔥", "What Hitting This Goal Would Change", esc(v(a.whyNow)).replace(/\n/g, "<br>"))}
    <p style="margin:24px 0 0;color:#9aa0a6;font-size:13px">Hit reply to email ${esc(a.fullName)} directly.</p>
  </div>
</div></body></html>`;

  const text = [
    `${partial ? "PARTIAL coaching application" : "New Coaching Application"} — Source: ${source}`,
    ...(partial ? [progress] : []),
    ``,
    `Name: ${a.fullName}`,
    `Email: ${a.email}`,
    `Phone: ${v(phone)}`,
    `Instagram / Facebook: ${v(ig)}`,
    `Age Range: ${v(a.ageRange)}`,
    `Fitness Level: ${a.fitnessLevel ? labelFor(FITNESS_LEVELS, a.fitnessLevel) : "—"}`,
    `Main Goal: ${v(goal)}`,
    `What's Gotten in the Way: ${v(obstacles)}`,
    `Willing to Invest Now: ${v(invest)}`,
    ``,
    `${QUESTIONS.whyNow}`,
    v(a.whyNow),
    ``,
    `Open in CRM: ${crmUrl}`,
  ].join("\n");

  return {
    subject: partial
      ? `[Lead] ⏳ PARTIAL Coaching Application — ${a.fullName}`
      : `[Lead] 💪 New Coaching Application — ${a.fullName}`,
    html,
    text,
  };
}

/** Pulls the video ID out of any common YouTube link format. */
export function youTubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** "We got your application" email to the applicant, linking to /next-steps. */
export function applicantEmail(
  a: Application,
  opts: { siteUrl?: string; bookUrl?: string } = {},
): { subject: string; html: string; text: string } {
  const base = site.confirmationEmail;
  // Video funnel applicants (bookUrl given) are told to book their call; everyone else gets "what happens next".
  const c = opts.bookUrl
    ? { ...base, body: base.funnelBody, linkIntro: base.funnelLinkIntro, linkButton: base.funnelLinkButton }
    : base;
  const first = a.fullName.split(/\s+/)[0];
  const siteUrl = (opts.siteUrl || "https://vitalfusioncoaching.com").replace(/\/$/, "");
  const nextUrl = opts.bookUrl || `${siteUrl}/next-steps`;

  const text = [
    `Hi ${first},`,
    ``,
    c.body,
    ``,
    c.linkIntro,
    nextUrl,
    ``,
    c.signOff,
    site.coachName,
    site.brand,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#0b0d12;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;padding:28px 16px">
  <div style="text-align:center;margin-bottom:20px">
    <img src="${siteUrl}/images/vf-logo.png" width="56" height="56" alt="${esc(site.brand)}" style="border-radius:12px">
  </div>
  <div style="background:#15171d;border:1px solid #2a2d35;border-radius:18px;padding:28px 24px;color:#f4f5f7">
    <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(c.heading)}</h1>
    <p style="margin:0 0 4px;font-size:16px;line-height:1.6;color:#d4d7dd">Hi ${esc(first)},</p>
    <p style="margin:12px 0 0;font-size:16px;line-height:1.6;color:#d4d7dd">${esc(c.body)}</p>
    <p style="margin:24px 0 14px;font-size:16px;line-height:1.6;color:#d4d7dd">${esc(c.linkIntro)}</p>
    <a href="${esc(nextUrl)}" style="display:inline-block;background:#6a9fc6;color:#ffffff;font-weight:700;font-size:17px;text-decoration:none;border-radius:12px;padding:14px 26px">${esc(c.linkButton)}</a>
    <p style="margin:28px 0 0;font-size:16px;line-height:1.6;color:#d4d7dd">${esc(c.signOff)}<br><strong style="color:#ffe7ab">${esc(site.coachName)}</strong><br>${esc(site.brand)}</p>
  </div>
  <p style="text-align:center;color:#6b707b;font-size:12px;margin:18px 0 0">You're receiving this because you applied at ${esc(siteUrl.replace(/^https?:\/\//, ""))}.</p>
</div></body></html>`;

  return { subject: c.subject, html, text };
}

/** Sends through Resend's REST API (no SDK needed). */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Same key = Resend sends it only once (for 24 h), so a retried request can't send a duplicate. */
  idempotencyKey?: string;
  /** Send later instead of now (ISO date). The returned id can cancel it with cancelEmail(). */
  scheduledAt?: string;
  /** Called with Resend's id for the email (needed to cancel a scheduled one). */
  onId?: (id: string) => void;
}): Promise<"sent" | "duplicate"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const from = process.env.FROM_EMAIL || "Vital Fusion Coaching <onboarding@resend.dev>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      ...(opts.scheduledAt ? { scheduled_at: opts.scheduledAt } : {}),
    }),
  });
  // 409 with an idempotency key means this email was already sent (or is being sent) by an earlier try.
  if (res.status === 409 && opts.idempotencyKey) return "duplicate";
  if (!res.ok) {
    throw new Error(`Resend error ${res.status}: ${await res.text()}`);
  }
  if (opts.onId) {
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    if (json.id) opts.onId(json.id);
  }
  return "sent";
}

/** Cancels an email scheduled with sendEmail({ scheduledAt }). Already sent or already cancelled is fine. */
export async function cancelEmail(id: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !id) return;
  const res = await fetch(`https://api.resend.com/emails/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok && res.status !== 404 && res.status !== 422) throw new Error(`Resend cancel error ${res.status}: ${await res.text()}`);
}
