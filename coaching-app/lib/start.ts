/** The client start page: the "Today" tasks, the hand-ticked checklist, and their check-in day. Pure. */

import { ONBOARDING_STEPS, stepIndex } from "./onboarding";

export type TodayTask = { id: string; title: string; why: string; time: string; path: string; state: "done" | "current" | "locked" };

const TODAY_COPY: Record<string, { title: string; why: string; time: string }> = {
  agreement: { title: "Sign your coaching agreement", why: "It covers how we work together, plus a few health questions so I can coach you safely.", time: "5 min" },
  questions: { title: "Fill in your onboarding form", why: "Your goals, schedule and food. It's what I build your plan from.", time: "10 min" },
  kickoff: { title: "Book your kickoff call", why: "We go over your meal plan and training plan together.", time: "1 min" },
};

/** The three things a new client does on day 1, with where each one stands. */
export function todayTasks(onboardingStep: string): TodayTask[] {
  const at = stepIndex(onboardingStep);
  return ONBOARDING_STEPS.map((s, i) => ({
    id: s.id,
    path: s.path,
    ...TODAY_COPY[s.id],
    state: i < at ? "done" : i === at ? "current" : "locked",
  }));
}

export type TickItem = { key: string; label: string; hint?: string };
export type TickGroup = { id: string; when: string; title: string; items: TickItem[] };

/** Everything the client ticks off by hand. The first group sits on Home; the rest on "How it works". */
export const TICK_GROUPS: TickGroup[] = [
  {
    id: "setup",
    when: "Before day 1",
    title: "Get set up",
    items: [
      { key: "app", label: "Download Trainerize and sign in", hint: "Check your email for an invite from Trainerize. Not there? Look in spam." },
      { key: "notifications", label: "Turn on Trainerize notifications", hint: "So you get your daily reminders." },
      { key: "photos", label: "Take your starting photos", hint: "Front, side and back. Add them in Trainerize." },
      { key: "scales", label: "Get a bathroom scale and a food scale" },
    ],
  },
  {
    id: "food",
    when: "Days 1–4",
    title: "Food log",
    items: [
      { key: "meals", label: "Photo of every meal and snack" },
      { key: "drinks", label: "Drinks too: coffee, alcohol, soda" },
      { key: "normal", label: "Eat like you normally do" },
      { key: "questions", label: "Questions ready for your kickoff call" },
    ],
  },
  {
    id: "live",
    when: "Around day 5",
    title: "Plan goes live",
    items: [
      { key: "kickoff_done", label: "Kickoff call done" },
      { key: "workout", label: "First workout done" },
      { key: "weighin", label: "Daily weigh-in done" },
    ],
  },
  {
    id: "checkin",
    when: "About a week later",
    title: "First check-in",
    items: [
      { key: "form", label: "Check-in form completed" },
      { key: "progress_photos", label: "Progress photos submitted" },
      { key: "call", label: "1-on-1 call booked, if you want one" },
    ],
  },
];

const TICK_KEYS = new Set(TICK_GROUPS.flatMap((g) => g.items.map((i) => i.key)));

export function isTickKey(key: string): boolean {
  return TICK_KEYS.has(key);
}

export type Ticks = Record<string, boolean>;

/** Only known keys that are ticked. Anything else stored on the row is dropped. */
export function cleanTicks(raw: unknown): Ticks {
  const out: Ticks = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (TICK_KEYS.has(k) && v === true) out[k] = true;
  }
  return out;
}

export function setTick(ticks: Ticks, key: string, on: boolean): Ticks {
  const out = { ...cleanTicks(ticks) };
  if (!TICK_KEYS.has(key)) return out;
  if (on) out[key] = true;
  else delete out[key];
  return out;
}

export function groupDone(group: TickGroup, ticks: Ticks): number {
  return group.items.filter((i) => ticks[i.key]).length;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The check-in day they picked in the onboarding form ("Sunday"), or null if they haven't yet. */
export function checkinDay(answers: unknown): string | null {
  const v = answers && typeof answers === "object" ? (answers as Record<string, unknown>).photoDay : null;
  if (typeof v !== "string") return null;
  return DAYS.find((d) => d.toLowerCase() === v.trim().toLowerCase()) ?? null;
}

/** The day after their check-in day: when Tyler's reply is due by. */
export function replyByDay(day: string): string {
  return DAYS[(DAYS.indexOf(day) + 1) % 7];
}
