/**
 * The 90 Day Challenge tab (pure, safe for the browser): one record per person Tyler has sent challenge forms to
 * (`legal_requests` with program = 'challenge'), joined with their payments and his setup ticks (`challenge_progress`).
 */
import { ageOn, PARQ_QUESTIONS } from "./agreement";
import type { Person } from "./crm-logic";
import { addDays, daysBetween, formatDate } from "./dates";
import type { LegalRequest } from "./legal";
import type { Pay } from "./revenue";
import { buildRoster, type RosterClient, type RosterNote } from "./roster";

export const SPOTS = 20;
export const CHALLENGE_DAYS = 90;
/** The first group's day 1. After that, people start on a Monday. */
export const FIRST_START = "2027-01-04";

/** The working files in Tyler's Drive ("90 Day Challenge" folder). */
export const CHALLENGE_FILES = [
  { label: "Master Plan", url: "https://docs.google.com/document/d/1svqdOF9WhIRqqx2gcu0J3WUwdIu-bUm2giRC3YYMht0/edit" },
  { label: "Commas course, scripts and lessons", url: "https://docs.google.com/document/d/1TRXLZ7EmlowI2SAwyMod6PK9lvD-3a_D0QGg0KBzs_8/edit" },
  { label: "Onboarding form", url: "https://docs.google.com/document/d/1LBsDhxKKmUk-RCH9pvh3ET9-tnGsAFwYS0rsokY3o8Q/edit" },
  { label: "Check-in forms", url: "https://docs.google.com/document/d/18ZbBy7gqofspjL27TS0sUtVihZN8rBksZrnJeM0AahU/edit" },
  { label: "Client plan template", url: "https://docs.google.com/document/d/1gH6PYJTxvbf1u5YBFKniJeknwzwZGy-izBFmyi4djB8/edit" },
  { label: "Meal plan templates", url: "https://docs.google.com/spreadsheets/d/12jyGVgUtTCTVCD6KbTGETGRhBIh2pJ6zjEVdnBVMBI0/edit" },
  { label: "Training templates", url: "https://docs.google.com/spreadsheets/d/1ao5HVlju1xPLWgANCS6qKt4UkA_IDaVr27kn-LLKLaU/edit" },
  { label: "Texts, offer and FAQ", url: "https://docs.google.com/document/d/1y3JpQD8r_NbsF-ZG2KTK8FwVoie-qWXU7Br64-t66m8/edit" },
] as const;

export type ProgressRow = {
  legal_id: string;
  in_trainerize: boolean;
  form_done: boolean;
  plan_live: boolean;
  paid_by_hand: boolean;
  health_ok: boolean;
  checkin_group: "A" | "B" | null;
  /** Week number → how it went. */
  checkins: Record<string, "done" | "missed"> | null;
};
export const TICKS = ["in_trainerize", "form_done", "plan_live", "paid_by_hand", "health_ok"] as const;
export type Tick = (typeof TICKS)[number];

/** Day 1 to suggest: January 4 until then, after that the next Monday. */
export function nextStart(today: string): string {
  if (today < FIRST_START) return FIRST_START;
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, ((8 - weekday) % 7) || 7);
}
export const dayNinety = (start: string) => addDays(start, CHALLENGE_DAYS - 1);

export type Money = { state: "paid" | "part" | "none" | "late"; label: string; /** Enough has come in to get them started. */ started: boolean };

/** Where their money stands, from the payments found in Commas and Stripe (or Tyler's own tick). */
export function moneyState(r: RosterClient, price: number | null, byHand: boolean): Money {
  const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: n % 1 === 0 ? 0 : 2, minimumFractionDigits: n % 1 === 0 ? 0 : 2 })}`;
  if (r.plan) {
    const paid = r.plan.schedule.filter((s) => s.state === "paid").length;
    const n = r.plan.schedule.length;
    const counted = `${paid} of ${n} payments`;
    if (paid === n) return { state: "paid", label: "Paid off", started: true };
    // His tick covers the start of a plan (paid some other way); it never hides a later payment that's late.
    if (paid === 0 && byHand) return { state: "part", label: "Started, marked by you", started: true };
    if (r.plan.behind > 0) return { state: "late", label: paid ? `${counted}, ${usd(r.plan.behind)} late` : `First payment late`, started: paid > 0 };
    return paid ? { state: "part", label: counted, started: true } : { state: "none", label: "Not paid yet", started: false };
  }
  if (byHand) return { state: "paid", label: r.paid > 0 ? `Paid ${usd(r.paid)}` : "Paid, marked by you", started: true };
  if (r.paid <= 0) return { state: "none", label: "Not paid yet", started: false };
  // Small gaps (a discount code, card fees) still count as paid in full.
  if (!price || r.paid >= price * 0.95) return { state: "paid", label: `Paid ${usd(r.paid)}`, started: true };
  return { state: "part", label: `${usd(r.paid)} of ${usd(price)}`, started: false };
}

export type Step = { key: "signed" | "paid" | "in_trainerize" | "form_done" | "plan_live"; label: string; done: boolean };
export type Stage = "forms" | "setup" | "ready" | "running" | "finished";
export type ChallengeClient = {
  id: string;
  token: string;
  name: string;
  first: string;
  email: string;
  phone: string | null;
  start: string;
  end: string;
  /** Day of the challenge (1 to 90), or null before day 1 and after day 90. */
  day: number | null;
  week: number | null;
  stage: Stage;
  signedAt: string | null;
  sentAt: string;
  openedAt: string | null;
  payHow: string;
  money: Money;
  paidByHand: boolean;
  payments: Pay[];
  schedule: NonNullable<RosterClient["plan"]>["schedule"] | null;
  steps: Step[];
  health: { yes: string[]; explanation: string | null; ok: boolean } | null;
  under18: boolean;
  group: "A" | "B" | null;
  checkins: Record<string, "done" | "missed">;
  note: string | null;
  driveUrl: string | null;
  pdf: boolean;
  checkpoints: { label: string; date: string }[];
};

const STAGE_ORDER: Record<Stage, number> = { forms: 0, setup: 0, ready: 1, running: 2, finished: 3 };

export function buildChallenge(requests: LegalRequest[], notes: RosterNote[], progress: ProgressRow[], pays: Pay[], today: string): ChallengeClient[] {
  const mine = requests.filter((r) => r.program === "challenge");
  const byId = new Map(mine.map((r) => [r.id, r]));
  const ticks = new Map(progress.map((p) => [p.legal_id, p]));
  // buildRoster does the payment matching, plan instalments, date changes and removed people, the same way as on Clients.
  return buildRoster(mine, notes, pays, today)
    .clients.map((c): ChallengeClient => {
      const r = byId.get(c.id)!;
      const t = ticks.get(c.id);
      const signed = r.status === "signed";
      const end = c.end ?? dayNinety(c.start);
      const n = daysBetween(c.start, today) + 1;
      const day = n >= 1 && today <= end ? n : null;
      const money = moneyState(c, r.price_total ? Number(r.price_total) : null, Boolean(t?.paid_by_hand));
      const steps: Step[] = [
        { key: "signed", label: "Forms signed", done: signed },
        { key: "paid", label: c.plan ? "First payment" : "Paid", done: money.started },
        { key: "in_trainerize", label: "In Trainerize", done: Boolean(t?.in_trainerize) },
        { key: "form_done", label: "Onboarding form in", done: Boolean(t?.form_done) },
        { key: "plan_live", label: "Plan live", done: Boolean(t?.plan_live) },
      ];
      const ready = steps.every((s) => s.done);
      const stage: Stage = !signed ? "forms" : today > end ? "finished" : !ready ? "setup" : day ? "running" : "ready";
      const yes = (r.parq ?? []).flatMap((a, i) => (a ? [PARQ_QUESTIONS[i]] : []));
      const dob = r.contact?.dob ?? "";
      return {
        id: c.id,
        token: r.token,
        name: c.name,
        first: c.name.split(" ")[0],
        email: c.email,
        phone: r.contact?.phone || c.phone,
        start: c.start,
        end,
        day,
        week: day ? Math.ceil(day / 7) : null,
        stage,
        signedAt: r.signed_at,
        sentAt: r.last_sent_at,
        openedAt: r.opened_at,
        payHow: c.plan ? "Payment plan" : r.pay_method === "financed" ? "Klarna" : "Paid in full",
        money,
        paidByHand: Boolean(t?.paid_by_hand),
        payments: c.payments,
        schedule: c.plan?.schedule ?? null,
        steps,
        health: signed && r.parq_any_yes ? { yes, explanation: r.parq_explanation, ok: Boolean(t?.health_ok) } : null,
        under18: /^\d{4}-\d{2}-\d{2}$/.test(dob) && ageOn(dob, today) < 18,
        group: t?.checkin_group ?? null,
        checkins: t?.checkins ?? {},
        note: c.note,
        driveUrl: r.drive_folder_url ?? null,
        pdf: signed && Boolean(r.pdf_path),
        checkpoints: [30, 60, 75, 90].map((d) => ({ label: d === 75 ? "Day 75: talk about what's next" : `Day ${d}: form and photos`, date: addDays(c.start, d - 1) })),
      };
    })
    .sort((a, b) => STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
}

export type Need = { id: string; name: string; hot: boolean; text: string };

/** What Tyler has to do for each person, most urgent first. */
export function challengeNeeds(clients: ChallengeClient[], today: string): Need[] {
  const out: Need[] = [];
  for (const c of clients) {
    const add = (hot: boolean, text: string) => out.push({ id: c.id, name: c.name, hot, text });
    if (c.stage === "finished") {
      if (c.money.state === "late") add(true, `Payment late (${c.money.label})`);
      continue;
    }
    const until = daysBetween(today, c.start);
    if (c.under18) add(true, "Their date of birth says they're under 18. Talk to them before going further.");
    if (c.health && !c.health.ok) add(true, "Answered yes to a health question. Read it before you build their plan.");
    if (c.stage === "forms") {
      const waited = daysBetween(c.sentAt.slice(0, 10), today);
      if (waited >= 1) add(until <= 3, `Hasn't signed their forms, sent ${waited === 1 ? "yesterday" : `${waited} days ago`}`);
      continue;
    }
    if (c.money.state === "late") add(true, `Payment late (${c.money.label})`);
    else if (!c.money.started) add(until <= 3, c.money.state === "part" ? `Only part paid so far (${c.money.label})` : "Signed, but no payment found yet");
    const step = (k: Step["key"]) => c.steps.find((s) => s.key === k)!.done;
    if (c.money.started) {
      if (!step("in_trainerize")) add(until <= 3, "Add them to Trainerize and send the onboarding form");
      else if (!step("form_done")) add(until <= 3, "Waiting on their onboarding form");
      else if (!step("plan_live")) add(until <= 2, "Build their plan and publish it in Trainerize");
    }
    if (c.day) {
      for (const d of [30, 60, 90]) if (c.day >= d - 1 && c.day <= d) add(false, `Day ${d} is ${c.day === d ? "today" : "tomorrow"}: form and photos`);
      if (c.day >= 75 && c.day <= 77) add(false, "Time to talk about what's next after day 90");
      const marked = Object.keys(c.checkins).map(Number).sort((a, b) => b - a);
      if (marked.length > 1 && marked[0] === marked[1] + 1 && marked.slice(0, 2).every((w) => c.checkins[w] === "missed")) add(true, "Missed two check-ins in a row. Call them.");
    }
  }
  return out.sort((a, b) => Number(b.hot) - Number(a.hot));
}

/** People from the challenge page who haven't been sent forms (or signed anything else) since they signed up, newest first. */
export function challengeLeads(people: Person[], requests: Pick<LegalRequest, "email" | "created_at" | "program">[]): (Person & { signedUp: string })[] {
  const norm = (s: string) => s.trim().toLowerCase();
  return people
    .filter((p) => p.challenge && p.email && p.status !== "not_fit")
    .map((p) => ({ ...p, signedUp: p.activities.find((a) => a.kind === "challenge")!.at }))
    .filter((p) => !requests.some((r) => norm(r.email) === norm(p.email!) && (r.program === "challenge" || r.created_at > p.signedUp)))
    .sort((a, b) => b.signedUp.localeCompare(a.signedUp));
}

/** An sms: link with the message filled in (works on iPhone and Android). */
export function smsLink(phone: string, body: string): string {
  return `sms:${phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(body)}`;
}
export const formsText = (first: string, link: string) => `Hey ${first}, here are your 90-Day Challenge forms. It's a few health questions and the agreement, about 5 minutes: ${link}`;
export const payText = (first: string, link: string) => `Hey ${first}, here's the link to pay for the 90-Day Challenge. Use the same email you signed with so I can match it to you: ${link}`;
/** The Commas checkout for how this person is paying: the payment plan's or the pay-in-full one. "" when none is saved. */
export const payLinkFor = (c: Pick<ChallengeClient, "schedule">, s: Pick<ChallengeSettings, "payUrl" | "planUrl">): string => (c.schedule ? s.planUrl : s.payUrl);
export const leadText = (first: string) => `Hey ${first}, it's Tyler from the 90-Day Challenge. Saw you signed up, love it. What made you want to do it now?`;

export type ChallengeSettings = { price: string; planTotal: string; planPayments: string; payUrl: string; planUrl: string };

/** Checks the prices and payment links Tyler saves. */
export function parseChallengeSettings(i: ChallengeSettings): { ok: ChallengeSettings } | { error: string } {
  const num = (s: string) => String(s ?? "").replace(/[$,\s]/g, "");
  const price = num(i.price);
  const planTotal = num(i.planTotal);
  const planPayments = num(i.planPayments);
  for (const [v, what] of [[price, "The full price"], [planTotal, "The payment plan total"]] as const) if (v && !(Number(v) >= 1 && Number(v) <= 100000)) return { error: `${what} needs to be a plain number, like 600.` };
  if (planPayments && !(Number.isInteger(Number(planPayments)) && Number(planPayments) >= 2 && Number(planPayments) <= 36)) return { error: "Use 2 to 36 payments." };
  const urls: string[] = [];
  for (const raw of [i.payUrl, i.planUrl]) {
    const s = String(raw ?? "").trim();
    if (!s) {
      urls.push("");
      continue;
    }
    try {
      const u = new URL(s);
      if (u.protocol !== "https:" || s.length > 500) throw new Error();
      urls.push(u.toString());
    } catch {
      return { error: "Paste the whole payment link, starting with https://" };
    }
  }
  return { ok: { price, planTotal, planPayments, payUrl: urls[0], planUrl: urls[1] } };
}

/** "Day 12 of 90", "Starts Jan 4", "Finished Apr 3". */
export function whereLabel(c: Pick<ChallengeClient, "day" | "start" | "end" | "stage">): string {
  if (c.day) return `Day ${c.day} of ${CHALLENGE_DAYS}`;
  return c.stage === "finished" ? `Finished ${formatDate(c.end, false)}` : `Starts ${formatDate(c.start, false)}`;
}
