import { youtubeId } from "./settings";
import { env } from "./env";

export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type Attachment = { filename: string; content: Uint8Array };

export async function sendEmail(msg: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: Attachment[];
  replyTo?: string;
  /** Resend drops a second send with the same key (within 24 h). */
  idempotencyKey?: string;
}): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey()}`,
      "Content-Type": "application/json",
      ...(msg.idempotencyKey ? { "Idempotency-Key": msg.idempotencyKey.slice(0, 256) } : {}),
    },
    body: JSON.stringify({
      from: env.fromEmail(),
      to: [msg.to],
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      ...(msg.replyTo || env.replyTo() ? { reply_to: msg.replyTo || env.replyTo() } : {}),
      ...(msg.attachments?.length
        ? {
            attachments: msg.attachments.map((a) => ({
              filename: a.filename,
              content: Buffer.from(a.content).toString("base64"),
            })),
          }
        : {}),
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}

function codeBlock(code: string | null): string {
  if (!code) return "";
  return `<div style="margin:22px 0 0;padding:16px;border:1px solid #2c3a52;border-radius:14px;background:#121a28;text-align:center">
      <p style="margin:0 0 6px;color:#a9c6e4;font-size:14px">Using the app from your home screen? Type this code instead:</p>
      <p style="margin:0;font-size:32px;font-weight:800;letter-spacing:0.25em;color:#ffffff;font-family:SFMono-Regular,Menlo,Consolas,monospace">${esc(code)}</p>
    </div>`;
}

function layout(
  heading: string,
  bodyHtml: string,
  buttonLabel: string,
  link: string,
  code: string | null,
  footnote: string,
): string {
  return `<!doctype html><html><body style="margin:0;background:#0b0d12;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;padding:28px 16px">
  <div style="background:#15171d;border:1px solid #2a2d35;border-radius:18px;padding:32px 24px;color:#f4f5f7">
    <p style="margin:0 0 6px;color:#6a9fc6;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;font-size:12px">Vital Fusion Coaching</p>
    <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(heading)}</h1>
    <div style="color:#d4d7dd;font-size:16px;line-height:1.6">${bodyHtml}</div>
    <p style="margin:28px 0 8px;text-align:center">
      <a href="${esc(link)}" style="display:inline-block;background:#6a9fc6;color:#ffffff;font-weight:700;font-size:18px;text-decoration:none;border-radius:14px;padding:16px 32px">${esc(buttonLabel)}</a>
    </p>
    ${codeBlock(code)}
    <p style="margin:18px 0 0;color:#8d939e;font-size:13px;line-height:1.5">${esc(footnote)}</p>
  </div>
  <p style="margin:16px 0 0;text-align:center;color:#8d939e;font-size:12px">Vital Fusion Coaching LLC · 1802 Charolais Court, Bel Air, MD 21015</p>
</div></body></html>`;
}

function codeText(code: string | null): string {
  return code ? `\n\nUsing the app from your home screen? Type this code instead: ${code}` : "";
}

/** The app's sign-in page, from any link into the app (for "link expired" notes). */
function loginUrl(link: string): string {
  try {
    return `${new URL(link).origin}/login`;
  } catch {
    return "the app";
  }
}

/** First email a new client gets when the coach adds them. */
export function inviteEmail(firstName: string, link: string, code: string | null = null) {
  const subject = "Welcome to Vital Fusion Coaching 💪 Start here";
  const html = layout(
    `Welcome, ${firstName}!`,
    `<p style="margin:0 0 12px">I'm excited to start working with you. Your start page has the 3 things to do today: sign your coaching agreement, fill in your onboarding form and book your kickoff call. It takes about 15 minutes.</p>
     <p style="margin:0">Tap the button below to open it. You'll also get a separate email from Trainerize, the app you'll use every day for your workouts, meals and check-ins.</p>
     <p style="margin:12px 0 0">– Tyler</p>`,
    "Open my start page",
    link,
    code,
    `The button and code sign you in, so please don't forward this email. They work once and expire in 1 hour. If they've expired, go to ${loginUrl(link)} and enter your email to get new ones.`,
  );
  const text = `Welcome, ${firstName}!\n\nYour start page has the 3 things to do today: sign your coaching agreement, fill in your onboarding form and book your kickoff call (about 15 minutes). Open it here:\n${link}${codeText(code)}\n\nThe link and code sign you in, work once and expire in 1 hour. If they've expired, go to ${loginUrl(link)} and enter your email to get new ones.\n\n– Tyler`;
  return { subject, html, text };
}

/** Sign-in email for someone who already has access. */
export function signInEmail(firstName: string, link: string, code: string | null = null) {
  const subject = code ? `Your Vital Fusion sign-in code: ${code}` : "Your Vital Fusion sign-in link";
  const html = layout(
    `Hi ${firstName}, here's how to sign in`,
    `<p style="margin:0">Tap the button below to sign in to your Vital Fusion coaching app${code ? ", or type the code into the app" : ""}.</p>`,
    "Sign in",
    link,
    code,
    "The link and code work once and expire in 1 hour. If you didn't ask for them, you can ignore this email.",
  );
  const text = `Hi ${firstName},\n\nSign in to your Vital Fusion coaching app here:\n${link}${codeText(code)}\n\nThe link and code work once and expire in 1 hour. If you didn't ask for them, you can ignore this email.`;
  return { subject, html, text };
}

/** Plain card email without a button (notices to the coach and receipts). */
export function card(heading: string, bodyHtml: string, footnote = ""): string {
  return `<!doctype html><html><body style="margin:0;background:#0b0d12;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 16px">
  <div style="background:#15171d;border:1px solid #2a2d35;border-radius:18px;padding:28px 22px;color:#f4f5f7">
    <p style="margin:0 0 6px;color:#6a9fc6;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;font-size:12px">Vital Fusion Coaching</p>
    <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25">${esc(heading)}</h1>
    <div style="color:#d4d7dd;font-size:15px;line-height:1.6">${bodyHtml}</div>
    ${footnote ? `<p style="margin:18px 0 0;color:#8d939e;font-size:13px;line-height:1.5">${esc(footnote)}</p>` : ""}
  </div>
  <p style="margin:16px 0 0;text-align:center;color:#8d939e;font-size:12px">Vital Fusion Coaching LLC · 1802 Charolais Court, Bel Air, MD 21015</p>
</div></body></html>`;
}

export function button(label: string, link: string): string {
  return `<p style="margin:22px 0 4px"><a href="${esc(link)}" style="display:inline-block;background:#6a9fc6;color:#ffffff;font-weight:700;font-size:16px;text-decoration:none;border-radius:12px;padding:13px 24px">${esc(label)}</a></p>`;
}

/**
 * Sent ~4 hours before a strategy session (lib/precall.ts): the time in their own time zone, and the pre-call video.
 * YouTube links get the video's thumbnail as a tappable picture; any other link gets a button.
 */
export function precallEmail(o: { firstName: string; start: string; timeZone: string | null; videoUrl: string; joinUrl: string | null; title: string }) {
  const tz = o.timeZone && isTimeZone(o.timeZone) ? o.timeZone : "America/New_York";
  const d = new Date(o.start);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);
  const zone = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "";
  const when = `${time}${zone ? ` ${zone}` : ""}`;
  const callName = /strateg/i.test(o.title) ? "strategy session" : "call";
  const yt = youtubeThumb(o.videoUrl);
  const video = yt
    ? `<p style="margin:18px 0 6px"><a href="${esc(o.videoUrl)}" style="display:block;text-decoration:none"><img src="${esc(yt)}" width="100%" alt="Watch the pre-call video" style="display:block;width:100%;max-width:516px;border-radius:12px;border:1px solid #2a2d35"></a></p>${button("▶ Watch the video", o.videoUrl)}`
    : button("▶ Watch the video", o.videoUrl);
  const join = o.joinUrl ? `<p style="margin:16px 0 0">When it's time, join here: <a href="${esc(o.joinUrl)}" style="color:#6a9fc6">${esc(o.joinUrl)}</a></p>` : "";
  return {
    subject: `Before our call at ${time} today 🎥`,
    html: card(
      `Hey ${o.firstName}, see you at ${when}!`,
      `<p style="margin:0 0 12px">Looking forward to our ${callName} today at <b>${esc(when)}</b>.</p>
       <p style="margin:0">Before we hop on, please watch this short video. It walks you through what we'll cover so we can make the most of our time together.</p>
       ${video}
       ${join}
       <p style="margin:16px 0 0">If something came up and you need a different time, just reply to this email.</p>
       <p style="margin:12px 0 0">– Tyler</p>`,
    ),
    text: `Hey ${o.firstName},\n\nLooking forward to our ${callName} today at ${when}.\n\nBefore we hop on, please watch this short video. It walks you through what we'll cover so we can make the most of our time together:\n${o.videoUrl}\n${o.joinUrl ? `\nWhen it's time, join here: ${o.joinUrl}\n` : ""}\nIf something came up and you need a different time, just reply to this email.\n\n– Tyler`,
  };
}

function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function youtubeThumb(url: string): string | null {
  const id = youtubeId(url);
  return id && /^[\w-]{6,20}$/.test(id) ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

/** Receipt to the client with their signed agreement attached. */
export function agreementClientEmail(firstName: string) {
  return {
    subject: "Your signed Vital Fusion coaching agreement",
    html: card(
      `Thanks, ${firstName}!`,
      `<p style="margin:0 0 12px">Your coaching agreement is signed. A copy is attached for your records, and you can find it any time in the app under ☰ More → Settings.</p>
       <p style="margin:0">Next up: your onboarding questions, so I can build your plan around your life.</p>
       <p style="margin:12px 0 0">– Tyler</p>`,
    ),
    text: `Thanks, ${firstName}!\n\nYour coaching agreement is signed. A copy is attached for your records, and you can find it any time in the app under ☰ More → Settings.\n\nNext up: your onboarding questions.\n\n– Tyler`,
  };
}

/** Notice to the coach when a client signs. Flags any "yes" on the health questions. */
export function agreementCoachEmail(opts: { clientName: string; parqYes: string[]; explanation: string; link: string }) {
  const flagged = opts.parqYes.length > 0;
  const heading = flagged
    ? `${opts.clientName} signed and answered YES on the health questions`
    : `${opts.clientName} signed their coaching agreement`;
  // "[LEGAL]" lets Tyler's Gmail filter file it.
  const subject = `[LEGAL] ${flagged ? "⚠️" : "✅"} ${heading}`;
  const flagHtml = flagged
    ? `<div style="margin:0 0 14px;padding:12px 14px;border:1px solid #5a4a26;border-radius:12px;background:#211b0e;color:#ffe2a8">
         <b>Answered YES to:</b><ul style="margin:6px 0 6px 18px;padding:0">${opts.parqYes.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
         <b>Their explanation:</b> ${esc(opts.explanation || "—")}
         <p style="margin:8px 0 0">Their plan is on hold until you review this. Decide whether you need a doctor's clearance.</p>
       </div>`
    : "";
  return {
    subject,
    html: card(
      heading,
      `${flagHtml}<p style="margin:0">The signed agreement is attached and saved on their profile.</p>${button("Open their profile", opts.link)}`,
    ),
    text: `${subject}\n\n${
      flagged ? `Answered YES to:\n- ${opts.parqYes.join("\n- ")}\nExplanation: ${opts.explanation || "-"}\nTheir plan is on hold until you review this.\n\n` : ""
    }The signed agreement is attached and saved on their profile:\n${opts.link}`,
  };
}

/** Coach → Legal: asks someone (not an app client) to sign the coaching agreement online. */
export function legalRequestEmail(firstName: string, link: string, challenge = false) {
  const what = challenge ? "please answer a few health questions and sign your agreement. Both are in one link, and it takes" : "please read and sign your coaching agreement. It takes";
  const title = challenge ? `You're almost in, ${firstName}!` : `Welcome, ${firstName}!`;
  return {
    subject: challenge ? "Your 90-Day Challenge forms" : "Please sign your Vital Fusion coaching agreement",
    html: card(
      title,
      `<p style="margin:0 0 12px">Before we get started, ${what} about 5 minutes on your phone or computer.</p>
       ${button(challenge ? "Open my forms" : "Read and sign", link)}
       <p style="margin:14px 0 0">You'll get a PDF copy by email as soon as you sign. Any questions, just reply to this email.</p>
       <p style="margin:12px 0 0">– Tyler</p>`,
    ),
    text: `${title}\n\nBefore we get started, ${what} about 5 minutes:\n${link}\n\nYou'll get a PDF copy by email as soon as you sign. Any questions, just reply to this email.\n\n– Tyler`,
  };
}

/** Receipt for a standalone agreement, PDF attached. `payLink` (90-Day Challenge) adds the checkout as the next step. */
export function legalSignedClientEmail(firstName: string, opts: { challenge?: boolean; payLink?: string | null } = {}) {
  const what = opts.challenge ? "Your 90-Day Challenge forms are signed" : "Your coaching agreement is signed";
  const pay = opts.payLink ? "One step left: your payment. If you already paid, you're all set." : "";
  return {
    subject: opts.challenge ? "Your signed 90-Day Challenge forms" : "Your signed Vital Fusion coaching agreement",
    html: card(
      `Thanks, ${firstName}!`,
      `<p style="margin:0 0 12px">${what}. A copy is attached for your records.</p>${opts.payLink ? `<p style="margin:0">${pay}</p>${button("Go to payment", opts.payLink)}` : ""}<p style="margin:${opts.payLink ? "14px" : "0"} 0 0">– Tyler</p>`,
    ),
    text: `Thanks, ${firstName}!\n\n${what}. A copy is attached for your records.\n\n${opts.payLink ? `${pay}\n${opts.payLink}\n\n` : ""}– Tyler`,
  };
}

/** Notice to the coach when a standalone (Legal tab) agreement is signed. */
export function legalSignedCoachEmail(opts: { clientName: string; parqYes: string[]; explanation: string; link: string; challenge?: boolean }) {
  const forms = opts.challenge ? "90-Day Challenge forms" : "coaching agreement";
  const where = opts.challenge ? "in your 90 Day Challenge tab" : "under Clients in your coach portal";
  const flagged = opts.parqYes.length > 0;
  const heading = flagged ? `${opts.clientName} signed and answered YES on the health questions` : `${opts.clientName} signed their ${forms}`;
  const subject = `[LEGAL] ${flagged ? "⚠️" : "✅"} ${heading}`;
  const flagHtml = flagged
    ? `<div style="margin:0 0 14px;padding:12px 14px;border:1px solid #5a4a26;border-radius:12px;background:#211b0e;color:#ffe2a8">
         <b>Answered YES to:</b><ul style="margin:6px 0 6px 18px;padding:0">${opts.parqYes.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
         <b>Their explanation:</b> ${esc(opts.explanation || "—")}
         <p style="margin:8px 0 0">Decide whether you need a doctor's clearance before they start.</p>
       </div>`
    : "";
  return {
    subject,
    html: card(heading, `${flagHtml}<p style="margin:0">The signed agreement is attached and saved ${where}.</p>${button(opts.challenge ? "Open the challenge" : "Open Clients", opts.link)}`),
    text: `${subject}\n\n${flagged ? `Answered YES to:\n- ${opts.parqYes.join("\n- ")}\nExplanation: ${opts.explanation || "-"}\n\n` : ""}The signed agreement is attached and saved ${where}:\n${opts.link}`,
  };
}

/** Notice to the coach with the client's onboarding answers. */
export function onboardingAnswersCoachEmail(opts: {
  clientName: string;
  link: string;
  groups: { section: string; items: { prompt: string; answer: string }[] }[];
}) {
  const subject = `📝 ${opts.clientName} finished their onboarding questions`;
  const html = card(
    `${opts.clientName} finished their onboarding questions`,
    `${opts.groups
      .map(
        (g) => `<h2 style="margin:18px 0 6px;font-size:15px;color:#6a9fc6;text-transform:uppercase;letter-spacing:0.06em">${esc(g.section)}</h2>
        ${g.items
          .map(
            (i) => `<p style="margin:0 0 8px"><span style="color:#8d939e">${esc(i.prompt)}</span><br>${esc(i.answer).replace(/\n/g, "<br>")}</p>`,
          )
          .join("")}`,
      )
      .join("")}${button("Open their profile", opts.link)}`,
  );
  const text = `${opts.clientName} finished their onboarding questions\n\n${opts.groups
    .map((g) => `${g.section.toUpperCase()}\n${g.items.map((i) => `${i.prompt}\n${i.answer}`).join("\n\n")}`)
    .join("\n\n")}\n\n${opts.link}`;
  return { subject, html, text };
}

/** Notice to the coach when a kickoff call is booked. */
export function kickoffBookedCoachEmail(opts: { clientName: string; when: string; link: string }) {
  const subject = `📅 ${opts.clientName} booked their kickoff call: ${opts.when}`;
  return {
    subject,
    html: card(
      `${opts.clientName} booked their kickoff call`,
      `<p style="margin:0">${esc(opts.when)}. They'll photograph their meals until then, and their plan draft will be ready before the call.</p>${button("Open their profile", opts.link)}`,
    ),
    text: `${opts.clientName} booked their kickoff call: ${opts.when}\n\n${opts.link}`,
  };
}

/** Notice to the coach when the AI has drafted a plan. */
export function planDraftCoachEmail(opts: { clientName: string; kickoff: string | null; targets: string; link: string; notes: string[] }) {
  const subject = `🧠 Plan draft ready for ${opts.clientName}${opts.kickoff ? ` (kickoff ${opts.kickoff})` : ""}`;
  const notes = opts.notes.length
    ? `<p style="margin:14px 0 6px"><b>Double-check before publishing:</b></p><ul style="margin:0 0 0 18px;padding:0">${opts.notes
        .map((n) => `<li>${esc(n)}</li>`)
        .join("")}</ul>`
    : "";
  return {
    subject,
    html: card(
      `${opts.clientName}'s plan draft is ready`,
      `<p style="margin:0">The AI drafted their nutrition plan and training program from their onboarding answers and food log.${
        opts.kickoff ? ` Their kickoff call is ${esc(opts.kickoff)}.` : ""
      }</p><p style="margin:12px 0 0"><b>Targets:</b> ${esc(opts.targets)}</p>${notes}${button("Review the draft", opts.link)}`,
      "Nothing goes to the client until you publish it.",
    ),
    text: `${subject}\n\nTargets: ${opts.targets}\n${opts.notes.length ? `\nDouble-check:\n- ${opts.notes.join("\n- ")}\n` : ""}\nReview it: ${opts.link}\n\nNothing goes to the client until you publish it.`,
  };
}

/** To the client the first time their meal plan or training program is published. */
export function planPublishedClientEmail(firstName: string, part: "nutrition" | "training", link: string) {
  const meals = part === "nutrition";
  const subject = meals ? "Your Vital Fusion nutrition plan is ready 🎉" : "Your Vital Fusion training program is ready 💪";
  const heading = meals ? `${firstName}, your nutrition plan is live!` : `${firstName}, your training program is live!`;
  const body = meals
    ? "Your daily targets and your perfect day are now in the app, under the Nutrition tab, with links to the calorie-tracking app to use. More meals to swap in are under ☰ More → Meal library."
    : "Your workouts are now in the app, under the Training tab, with sets, reps and rest for every exercise.";
  return {
    subject,
    html: card(heading, `<p style="margin:0">${esc(body)}</p><p style="margin:12px 0 0">– Tyler</p>${button(meals ? "Open my nutrition plan" : "Open my training", link)}`),
    text: `${heading}\n\n${body}\n\n${link}\n\n– Tyler`,
  };
}

/** A client's check-in (or other form) for the coach. Subject starts with "[Check-in]" for a Gmail filter. */
export function checkinCoachEmail(opts: {
  clientName: string;
  formTitle: string;
  isCheckin: boolean;
  date: string;
  numbers: string[];
  summary: { summary: string[]; wins: string[]; concerns: string[]; suggestions: { change: string; reason: string }[] } | null;
  answers: { prompt: string; answer: string }[];
  link: string;
}) {
  const subject = opts.isCheckin ? `[Check-in] ${opts.clientName} · ${opts.date}` : `[Form] ${opts.clientName} · ${opts.formTitle}`;
  const list = (title: string, items: string[]) =>
    items.length ? `<p style="margin:14px 0 4px"><b>${esc(title)}</b></p><ul style="margin:0 0 0 18px;padding:0">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "";
  const s = opts.summary;
  const html = card(
    opts.isCheckin ? `${opts.clientName}'s check-in` : `${opts.clientName} filled in “${opts.formTitle}”`,
    `${list("This week's numbers", opts.numbers)}${
      s
        ? `${list("AI summary", s.summary)}${list("Wins", s.wins)}${list("Watch", s.concerns)}${list(
            "Suggested changes",
            s.suggestions.map((x) => `${x.change} (${x.reason})`),
          )}`
        : ""
    }<p style="margin:14px 0 4px"><b>Their answers</b></p><table style="width:100%;border-collapse:collapse;font-size:14px">${opts.answers
      .map(
        (a) =>
          `<tr><td style="padding:6px 8px 6px 0;color:#9aa3b2;vertical-align:top;width:45%">${esc(a.prompt)}</td><td style="padding:6px 0;vertical-align:top">${esc(a.answer)}</td></tr>`,
      )
      .join("")}</table>${button(s ? "Review & reply (AI draft ready)" : "Review & reply", opts.link)}`,
    "Reply from the app so it shows up in their app. Replying to this email goes to them by email instead.",
  );
  const text = [
    subject,
    "",
    "This week's numbers:",
    ...opts.numbers.map((n) => `- ${n}`),
    ...(s ? ["", "AI summary:", ...s.summary.map((x) => `- ${x}`), ...(s.suggestions.length ? ["", "Suggested changes:", ...s.suggestions.map((x) => `- ${x.change} (${x.reason})`)] : [])] : []),
    "",
    "Their answers:",
    ...opts.answers.map((a) => `- ${a.prompt}: ${a.answer}`),
    "",
    `Review and reply: ${opts.link}`,
  ].join("\n");
  return { subject, html, text };
}

/** To the client when the coach replies to their check-in. */
export function checkinReplyClientEmail(firstName: string, link: string) {
  const subject = "Tyler replied to your check-in 💬";
  return {
    subject,
    html: card(`${firstName}, Tyler replied`, `<p style="margin:0">Your coach has read your check-in and sent you feedback in the app.</p>${button("Read Tyler's reply", link)}`),
    text: `${firstName}, Tyler replied to your check-in.\n\nRead it in the app: ${link}`,
  };
}

/** Reminder when push notifications aren't set up: today's plan (morning) or what's still open (evening). */
export function reminderEmail(
  firstName: string,
  kind: "morning" | "evening",
  lines: string[],
  link: string,
  opts: { subject?: string; intro?: string } = {},
) {
  const subject = opts.subject ?? (kind === "morning" ? "Your plan for today" : "Still to do today");
  const intro = opts.intro ?? (kind === "morning" ? `Here's what's on your calendar today, ${firstName}:` : `${firstName}, a few things are still open today:`);
  const list = lines.map((l) => `<li style="margin:0 0 6px">${esc(l)}</li>`).join("");
  return {
    subject,
    html: card(subject, `<p style="margin:0 0 10px">${esc(intro)}</p><ul style="margin:0;padding-left:20px">${list}</ul>${button("Open the app", link)}<p style="margin:16px 0 0;color:#8d939e;font-size:13px">Turn on notifications in the app's Settings to get these on your phone instead. You can turn reminders off there too.</p>`),
    text: `${intro}\n${lines.map((l) => `- ${l}`).join("\n")}\n\nOpen the app: ${link}\n\nTurn on notifications in the app's Settings to get these on your phone instead, or turn reminders off there.`,
  };
}

/** Daily note to Tyler about clients who've gone quiet. "[At risk]" lets a Gmail filter file it. */
export function atRiskDigestEmail(risks: { name: string; level: "high" | "watch"; reasons: string[] }[], link: string) {
  const high = risks.filter((r) => r.level === "high").length;
  const subject = `[At risk] ${risks.length} client${risks.length === 1 ? "" : "s"} need${risks.length === 1 ? "s" : ""} a nudge${high ? ` (${high} urgent)` : ""}`;
  const rows = risks
    .map(
      (r) =>
        `<p style="margin:0 0 12px"><b style="color:#f4f5f7">${r.level === "high" ? "🔴" : "🟡"} ${esc(r.name)}</b><br><span style="color:#b6bcc6">${r.reasons.map(esc).join(" · ")}</span></p>`,
    )
    .join("");
  return {
    subject,
    html: card("Clients who've gone quiet", `${rows}<p style="margin:0">A quick text or voice note today goes a long way.</p>${button("Open your coach Home", link)}`),
    text: `Clients who've gone quiet:\n\n${risks.map((r) => `${r.level === "high" ? "URGENT" : "Watch"}: ${r.name} (${r.reasons.join("; ")})`).join("\n")}\n\n${link}`,
  };
}
