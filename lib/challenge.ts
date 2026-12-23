// The 90-Day Challenge sign-up (/challenge): four tap questions, then name, phone, email and (optional) Instagram or
// Facebook. Tyler reaches out personally, so there's no follow-up sequence: they get one confirmation email, he gets an
// alert with a "Text them" button, and the lead shows in the coach portal's CRM (funnel_leads kind "challenge").
import { cleanSocial, isHandle, labelFor } from "./application";
import { challenge as C } from "../content/challenge";

export const CHALLENGE_GOALS = [
  { value: "lose_fat", label: "Lose fat and get lean" },
  { value: "recomp", label: "Lose fat and build muscle" },
  { value: "build_muscle", label: "Build muscle" },
  { value: "back_in_shape", label: "Get back in shape" },
] as const;

export const CHALLENGE_BLOCKS = [
  { value: "consistency", label: "Staying consistent" },
  { value: "nutrition", label: "Not knowing what to eat" },
  { value: "training", label: "Not knowing how to train" },
  { value: "time", label: "Not enough time" },
  { value: "accountability", label: "No one holding me accountable" },
] as const;

export const CHALLENGE_AGES = [
  { value: "18-24", label: "18 to 24" },
  { value: "25-34", label: "25 to 34" },
  { value: "35-44", label: "35 to 44" },
  { value: "45-54", label: "45 to 54" },
  { value: "55+", label: "55 or older" },
] as const;

/** Ready to start + okay with paying, in one tap (Tyler, Dec 23: someone thought the challenge was free). Never say the amount. */
export const CHALLENGE_START = [
  { value: "yes", label: "Yes, I'm ready to start and invest in myself" },
  { value: "questions", label: "I'm interested, but I have questions first" },
  { value: "later", label: "I'm ready to invest, but I need to start later" },
  { value: "no", label: "I can't invest in coaching right now" },
] as const;

/** Once the challenge has kicked off, this asks about starting soon instead of January 4. */
export function startQuestion(started: boolean): string {
  return `This is paid 1:1 coaching, so it's an investment in yourself. Are you ready to start${started ? "" : " January 4"}?`;
}

export function hasStarted(now: Date = new Date()): boolean {
  return now.getTime() >= Date.parse(C.startsAt);
}

export type ChallengeLead = { name: string; firstName: string; email: string; phone: string; social: string; goal: string; age: string; block: string; start: string; source: string };
export type ChallengeErrors = Partial<Record<"name" | "email" | "phone" | "social" | "goal" | "age" | "block" | "start", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Used by the form (before sending) and the API (never trust the browser). The API passes `ageOptional` so someone who
 * opened the page before the age question was added can still send it. */
export function validateChallengeLead(raw: unknown, ageOptional = false): { ok: true; data: ChallengeLead } | { ok: false; errors: ChallengeErrors } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim() : "");
  const errors: ChallengeErrors = {};
  const pick = (key: "goal" | "age" | "block" | "start", list: readonly { value: string }[]) => {
    const v = str(r[key]);
    if (!list.some((o) => o.value === v)) errors[key] = "Please choose one.";
    return v;
  };
  const goal = pick("goal", CHALLENGE_GOALS);
  const age = ageOptional && !str(r.age) ? "" : pick("age", CHALLENGE_AGES);
  const block = pick("block", CHALLENGE_BLOCKS);
  const start = pick("start", CHALLENGE_START);
  const name = str(r.name).slice(0, 80);
  if (name.length < 2) errors.name = "Please enter your name.";
  const email = str(r.email).toLowerCase().slice(0, 200);
  if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email.";
  const phone = str(r.phone).slice(0, 30);
  const digits = phone.replace(/\D/g, "").length;
  if (digits < 10 || digits > 15) errors.phone = "Please enter a valid phone number, with the area code.";
  const social = cleanSocial(r.social);
  if (social.length > 80) errors.social = "Please keep this shorter.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { name, firstName: name.split(" ")[0], email, phone, social, goal, age, block, start, source: str(r.source).slice(0, 60) || C.name } };
}

/** What's saved with the lead, in plain words, so the CRM can show it. */
export function challengeDetails(l: ChallengeLead): Record<string, string> {
  return {
    phone: l.phone,
    ...(l.social ? { instagram: l.social } : {}),
    goal: labelFor(CHALLENGE_GOALS, l.goal),
    ...(l.age ? { age: labelFor(CHALLENGE_AGES, l.age) } : {}),
    obstacle: labelFor(CHALLENGE_BLOCKS, l.block),
    start: labelFor(CHALLENGE_START, l.start),
  };
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
const FONT = "font-family:Arial, Helvetica, sans-serif;";
const P = `margin:0 0 16px;${FONT}font-size:16px;line-height:24px;color:#1f2328;`;

/** The confirmation they get right away. No price, no pitch: it says what happens next. */
export function challengeEmail(l: ChallengeLead, started: boolean): { subject: string; html: string; text: string } {
  const what = [
    "A training program built for you",
    "A nutrition plan I update every week",
    "Weekly check-ins, and a 1:1 call with me every two weeks",
    "24/7 texting with me",
    "A daily checklist that I check every day",
  ];
  const intro = started
    ? "You're on the list for The 90-Day Challenge. Your 90 days start on whatever day we kick off."
    : `You're on the list for The 90-Day Challenge. Day 1 is ${C.startLabel} and day 90 is ${C.endLabel}.`;
  const next = "I'll text you personally so we can talk about where you're at and I can walk you through the details, including the investment. If you'd rather talk sooner, just reply to this email.";
  const foot = "You're getting this because you signed up for The 90-Day Challenge at vitalfusioncoaching.com.";
  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Vital Fusion Coaching</title></head>
<body style="margin:0;padding:0;background-color:#f4f5f7;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7"><tr><td align="center" style="padding:24px 12px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:12px;padding:28px 24px;">
<p style="${P}">Hey ${esc(l.firstName)},</p>
<p style="${P}">${esc(intro)}</p>
<p style="${P}">${esc(next)}</p>
<p style="${P}margin-bottom:8px;font-weight:bold;">What the 90 days include:</p>
<ul style="margin:0 0 16px;padding:0 0 0 20px;${FONT}font-size:16px;line-height:26px;color:#1f2328;">${what.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
<p style="${P}margin-bottom:0;">Talk soon,<br>Tyler</p>
</td></tr>
<tr><td align="center" style="padding:16px 12px 0;"><p style="margin:0;${FONT}font-size:12px;line-height:18px;color:#8d939e;">Vital Fusion Coaching &middot; 1802 Charolais Court, Bel Air, MD 21015<br>${foot}</p></td></tr>
</table></td></tr></table></body></html>`;
  const text = [`Hey ${l.firstName},`, "", intro, "", next, "", "What the 90 days include:", ...what.map((w) => `- ${w}`), "", "Talk soon,", "Tyler", "", "Vital Fusion Coaching · 1802 Charolais Court, Bel Air, MD 21015", foot].join("\n");
  return { subject: "You're on the list for The 90-Day Challenge 💪", html, text };
}

/** Alert to Tyler, built to be acted on from his phone. */
export function coachChallengeEmail(l: ChallengeLead, ad = ""): { subject: string; html: string; text: string } {
  const d = challengeDetails(l);
  const tel = l.phone.replace(/[^\d+]/g, "");
  const handle = l.social && isHandle(l.social) ? l.social.replace(/^@/, "") : "";
  const crm = `https://app.vitalfusioncoaching.com/coach/crm?q=${encodeURIComponent(l.email)}`;
  const rows: [string, string][] = [["Goal", d.goal], ["Age", d.age || "Not given"], ["What's stopped them", d.obstacle], ["Ready to start and invest?", d.start], ["Phone", l.phone], ["Email", l.email], ["Instagram / Facebook", l.social || "Not given"], ["Source", l.source], ...(ad ? ([["Ad", ad]] as [string, string][]) : [])];
  const btn = (label: string, href: string, main = false) =>
    `<a href="${esc(href)}" style="display:inline-block;margin:0 6px 8px 0;padding:12px 18px;border-radius:10px;${FONT}font-weight:bold;font-size:15px;text-decoration:none;${main ? "background:#5a8bb3;color:#ffffff" : "background:#e6ebf1;color:#1f2328"}">${label}</a>`;
  const html = `<div style="max-width:560px;${FONT}color:#1f2328">
<p style="margin:0 0 4px;font-size:22px;line-height:28px;font-weight:bold">${esc(l.name)}</p>
<p style="margin:0 0 16px;font-size:15px;color:#5b6270">Signed up for The 90-Day Challenge</p>
<p style="margin:0 0 12px">${btn("Text them", `sms:${tel}`, true)}${btn("Call", `tel:${tel}`)}${handle ? btn("Instagram", `https://instagram.com/${handle}`) : ""}${btn("Open in CRM", crm)}</p>
${rows.map(([k, v]) => `<p style="margin:0 0 6px;font-size:15px;line-height:22px"><b>${esc(k)}:</b> ${esc(v)}</p>`).join("")}</div>`;
  return { subject: `[Challenge] 🔥 ${l.name} signed up`, html, text: [`${l.name} signed up for The 90-Day Challenge`, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", `Open in CRM: ${crm}`].join("\n") };
}
