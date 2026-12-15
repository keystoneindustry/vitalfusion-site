// The Physique Audit (/audit): a free 22-question quiz for guys who lift but still look skinny fat.
// It scores 5 areas out of 10, gives an overall score out of 100, names their #1 bottleneck and
// 3 things to fix this week, plus a daily protein target. Everything people see (questions, scoring,
// results wording, the results email and the personal pieces of the follow-up emails) lives in this file.
// Flow: quiz → name + email → results on screen → /api/audit emails the results, starts the follow-ups
// (Resend Automation on the event below), saves the lead and tells the coach.

import { bodyComp, BODY_TYPES } from "./macros";

export const AUDIT = {
  event: "physique_audit.completed",
  pill: "Free · 3 minutes · For guys who lift",
  intro: "Find the #1 thing holding your physique back. Answer 22 quick questions and get your score, your biggest bottleneck and your exact next steps.",
  startButton: "Start my audit",
  note: "Free. Your results show up right away, and a copy goes to your inbox.",
  stats: [
    { value: "22", label: "Quick questions" },
    { value: "3", label: "Minutes" },
    { value: "5", label: "Areas scored" },
    { value: "1", label: "Bottleneck" },
  ],
  gets: [
    { name: "Your physique score", text: "One number out of 100, so you know where you stand today." },
    { name: "Your #1 bottleneck", text: "The one thing costing you the most progress. Not a list of 20." },
    { name: "5 areas scored", text: "Training, nutrition, daily movement, recovery and consistency, each out of 10." },
    { name: "Your exact next steps", text: "What to do this week, your daily protein target, and what to fix after that." },
  ],
  coachQuote: "I've been the skinny guy and I've been 205 and fluffy. These are the exact things I had to fix to get lean.",
  disclaimer: "This audit is general fitness education, not medical advice. Talk to your doctor before changing your diet or training.",
  resultsVary: "Individual results vary.",
} as const;

/* ───────── Questions ───────── */

export type AreaKey = "training" | "nutrition" | "movement" | "recovery" | "consistency";

export const AREAS: { key: AreaKey; label: string; weight: number }[] = [
  { key: "training", label: "Training", weight: 25 },
  { key: "nutrition", label: "Nutrition", weight: 30 },
  { key: "consistency", label: "Consistency", weight: 20 },
  { key: "recovery", label: "Recovery", weight: 15 },
  { key: "movement", label: "Daily movement", weight: 10 },
];

export const AUDIT_GOALS = [
  { value: "skinny_fat", label: "Fix the skinny fat look", detail: "Lose the belly and build muscle at the same time" },
  { value: "lose_fat", label: "Lose belly fat", detail: "Get lean enough to see my abs" },
  { value: "build_muscle", label: "Build muscle", detail: "Fill out my chest, shoulders and arms" },
] as const;

/** `gap` is the one-line diagnosis shown under "Also holding you back" when they pick a weak answer. */
type Option = { value: string; label: string; detail?: string; pts: number; gap?: string };
export type ScoredQuestion = { id: ScoredId; area: AreaKey; q: string; hint?: string; options: Option[] };
export type ScoredId = "liftDays" | "program" | "effort" | "progress" | "protein" | "calories" | "mealPlan" | "eatingOut" | "weekends" | "steps" | "cardio" | "sleep" | "energy" | "drinks" | "restarts" | "weeks";

/** The scored questions, in the order they are asked. `pts` is out of 10. */
export const QUESTIONS: ScoredQuestion[] = [
  {
    id: "liftDays", area: "training", q: "How many days a week do you lift weights?",
    options: [
      { value: "0", label: "I don't lift right now", pts: 0, gap: "You're not lifting, so there's nothing telling your body to build muscle." },
      { value: "1-2", label: "1 to 2 days", pts: 4, gap: "You lift 1 to 2 days a week, which isn't enough to build muscle." },
      { value: "3-4", label: "3 to 4 days", pts: 10 },
      { value: "5+", label: "5 or more days", pts: 9 },
    ],
  },
  {
    id: "program", area: "training", q: "How do you decide what to do in the gym?",
    options: [
      { value: "written", label: "I follow a written program", pts: 10 },
      { value: "routine", label: "I do the same few workouts I know", pts: 6, gap: "You repeat the same workouts, without a program that builds week to week." },
      { value: "wing", label: "I decide when I get there", pts: 1, gap: "You decide your workout when you walk in, so nothing builds on last week." },
    ],
  },
  {
    id: "effort", area: "training", q: "How hard are most of your sets?",
    hint: "Think about the last few reps.",
    options: [
      { value: "close", label: "Hard. I stop 1 to 2 reps before I'd fail", pts: 10 },
      { value: "medium", label: "Pretty hard, but I could do 3 or 4 more", pts: 5, gap: "You stop your sets with 3 or 4 reps left, which is too easy to force growth." },
      { value: "easy", label: "I stop when it starts to burn", pts: 2, gap: "You stop your sets when they start to burn, long before they do anything." },
      { value: "unsure", label: "Not sure", pts: 3, gap: "You're not sure how hard your sets are, so they're probably too easy." },
    ],
  },
  {
    id: "progress", area: "training", q: "Have your lifts gone up in the last 3 months?",
    hint: "More weight or more reps on your main exercises.",
    options: [
      { value: "yes", label: "Yes, clearly", pts: 10 },
      { value: "little", label: "A little", pts: 6, gap: "Your lifts are only creeping up, so muscle is coming slower than it should." },
      { value: "no", label: "Not really", pts: 2, gap: "Your lifts haven't moved in 3 months." },
      { value: "untracked", label: "I don't track my lifts", pts: 0, gap: "You don't track your lifts, so you can't tell if you're progressing." },
    ],
  },
  {
    id: "protein", area: "nutrition", q: "How's your protein?",
    options: [
      { value: "track", label: "I track it and hit my number", pts: 10 },
      { value: "try", label: "I try to eat a lot, but I don't track", pts: 5, gap: "You're guessing on protein, and guesses usually come in low." },
      { value: "no_idea", label: "No idea how much I eat", pts: 1, gap: "You don't know how much protein you eat." },
    ],
  },
  {
    id: "calories", area: "nutrition", q: "Do you know how many calories you eat?",
    options: [
      { value: "track", label: "Yes, I track most days", pts: 10 },
      { value: "rough", label: "I have a rough idea", pts: 5, gap: "You only have a rough idea of your calories, so you can't tell if you're in a deficit." },
      { value: "no_idea", label: "No idea", pts: 1, gap: "You don't know how many calories you eat, so fat loss is a coin flip." },
    ],
  },
  {
    id: "mealPlan", area: "nutrition", q: "Do you know what you're eating tomorrow?",
    options: [
      { value: "planned", label: "Yes, it's planned or prepped", pts: 10 },
      { value: "rough", label: "Roughly. I eat about the same things", pts: 7 },
      { value: "no", label: "No, I figure it out as I go", pts: 2, gap: "You figure out your meals as you go, and that's where most diets fall apart." },
    ],
  },
  {
    id: "eatingOut", area: "nutrition", q: "How many meals a week are takeout, fast food or a restaurant?",
    options: [
      { value: "0-2", label: "0 to 2", pts: 10 },
      { value: "3-5", label: "3 to 5", pts: 6, gap: "3 to 5 meals a week are eaten out, and those calories are hard to count." },
      { value: "6+", label: "6 or more", pts: 2, gap: "6 or more meals a week are eaten out, so your calories are mostly a guess." },
    ],
  },
  {
    id: "weekends", area: "nutrition", q: "How do your weekends compare to your weekdays?",
    hint: "Food and drinks, Friday night to Sunday.",
    options: [
      { value: "same", label: "About the same", pts: 10 },
      { value: "looser", label: "A bit looser", pts: 6, gap: "Your weekends are looser than your weekdays, which slows down your fat loss." },
      { value: "off", label: "Totally off the rails", pts: 1, gap: "Your weekends undo most of what you do during the week." },
    ],
  },
  {
    id: "steps", area: "movement", q: "About how many steps do you get a day?",
    options: [
      { value: "8k+", label: "8,000 or more", pts: 10 },
      { value: "4-7k", label: "4,000 to 7,000", pts: 5, gap: "Your steps are on the low side, so you burn less than you think." },
      { value: "under4k", label: "Under 4,000", pts: 1, gap: "You get under 4,000 steps a day." },
      { value: "unsure", label: "Not sure", pts: 3, gap: "You don't know your daily steps, which usually means they're low." },
    ],
  },
  {
    id: "cardio", area: "movement", q: "How many cardio sessions do you do a week?",
    hint: "20 minutes or more of walking on an incline, biking, running and so on.",
    options: [
      { value: "3+", label: "3 or more", pts: 10 },
      { value: "1-2", label: "1 or 2", pts: 6, gap: "1 or 2 cardio sessions a week leaves fat loss on the table." },
      { value: "0", label: "None", pts: 2, gap: "You don't do any cardio, so your diet has to do all the work." },
    ],
  },
  {
    id: "sleep", area: "recovery", q: "How much do you sleep on a normal night?",
    options: [
      { value: "7+", label: "7 hours or more", pts: 10 },
      { value: "6-7", label: "6 to 7 hours", pts: 6, gap: "You're a little short on sleep, which costs you recovery." },
      { value: "under6", label: "Under 6 hours", pts: 1, gap: "You sleep under 6 hours, so you're not recovering from your training." },
    ],
  },
  {
    id: "energy", area: "recovery", q: "How's your energy in most workouts?",
    options: [
      { value: "good", label: "Good. I feel strong", pts: 10 },
      { value: "ok", label: "Up and down", pts: 6, gap: "Your energy in the gym is up and down, a sign your recovery or food is off." },
      { value: "low", label: "Low. I drag through them", pts: 2, gap: "You drag through your workouts, so you can't train hard enough to grow." },
    ],
  },
  {
    id: "drinks", area: "recovery", q: "How many alcoholic drinks do you have in a normal week?",
    options: [
      { value: "0-2", label: "0 to 2", pts: 10 },
      { value: "3-6", label: "3 to 6", pts: 6, gap: "3 to 6 drinks a week adds calories and takes the edge off your recovery." },
      { value: "7+", label: "7 or more", pts: 2, gap: "7 or more drinks a week is holding back your fat loss and your sleep." },
    ],
  },
  {
    id: "restarts", area: "consistency", q: "How many times have you \"started over\" in the last year?",
    hint: "New plan, new diet, fresh start on Monday.",
    options: [
      { value: "0", label: "None. I've stayed on it", pts: 10 },
      { value: "1-2", label: "Once or twice", pts: 6, gap: "You've restarted once or twice this year, and each restart costs you weeks." },
      { value: "3+", label: "3 or more times", pts: 1, gap: "You've started over 3 or more times this year." },
    ],
  },
  {
    id: "weeks", area: "consistency", q: "In a normal month, how many weeks do you hit every planned workout?",
    options: [
      { value: "4", label: "All 4", pts: 10 },
      { value: "2-3", label: "2 or 3", pts: 6, gap: "You miss workouts 1 or 2 weeks out of every month." },
      { value: "0-1", label: "1 or none", pts: 1, gap: "You rarely get through a full week of workouts." },
    ],
  },
];

/** Questions that aren't scored. They shape the wording of the results and tell the coach more about the lead. */
export type ContextId = "tryingFor" | "experience" | "derail";
export const CONTEXT: Record<ContextId, { q: string; hint?: string; options: { value: string; label: string }[] }> = {
  tryingFor: {
    q: "How long have you been trying to change how you look?",
    options: [
      { value: "lt6m", label: "Less than 6 months" },
      { value: "6-12m", label: "6 to 12 months" },
      { value: "1-2y", label: "1 to 2 years" },
      { value: "2y+", label: "More than 2 years" },
    ],
  },
  experience: {
    q: "How long have you been lifting?",
    options: [
      { value: "new", label: "I'm just starting" },
      { value: "lt1y", label: "Less than a year" },
      { value: "1-3y", label: "1 to 3 years" },
      { value: "3y+", label: "More than 3 years" },
    ],
  },
  derail: {
    q: "What usually knocks you off track?",
    hint: "Pick the biggest one.",
    options: [
      { value: "work", label: "Work gets busy" },
      { value: "social", label: "Weekends and going out" },
      { value: "results", label: "I don't see results, so I lose motivation" },
      { value: "bored", label: "I get bored of the plan" },
      { value: "unsure", label: "I'm never sure I'm doing the right thing" },
    ],
  },
};
export const CONTEXT_IDS = Object.keys(CONTEXT) as ContextId[];

/** Screen order: goal, how long they've been at it, body type, weight, lifting experience, the scored questions, what derails them, then name + email. */
export const AUDIT_STEPS = ["goal", "tryingFor", "bodyType", "weight", "experience", ...QUESTIONS.map((q) => q.id), "derail", "contact"] as const;
/** How many questions there are (every screen but the name + email one). */
export const QUESTION_COUNT = AUDIT_STEPS.length - 1;
export type AuditStep = (typeof AUDIT_STEPS)[number];

/* ───────── Input + validation ───────── */

export type AuditInput = {
  name: string;
  firstName: string;
  email: string;
  source: string;
  goal: (typeof AUDIT_GOALS)[number]["value"];
  bodyFatPct: number;
  weightLb: number;
  answers: Record<ScoredId, string>;
  context: Record<ContextId, string>;
};

export type AuditErrors = Partial<Record<AuditStep | "name" | "email", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Checks the whole quiz, or only the fields in `only` (one screen at a time in the form). */
export function validateAudit(raw: unknown, only?: readonly string[]): { ok: true; data: AuditInput } | { ok: false; errors: AuditErrors } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
  const check = (k: string) => !only || only.includes(k);
  const errors: AuditErrors = {};

  const name = str(r.name).replace(/\s+/g, " ").slice(0, 80);
  const email = str(r.email).toLowerCase().slice(0, 200);
  if (check("name") && !name) errors.name = "Please enter your first name.";
  if (check("email") && !EMAIL_RE.test(email)) errors.email = "Please enter a valid email.";

  const goal = str(r.goal);
  if (check("goal") && !AUDIT_GOALS.some((g) => g.value === goal)) errors.goal = "Please pick your main goal.";

  const bodyFatPct = Number(str(r.bodyFatPct));
  if (check("bodyType") && !BODY_TYPES.male.some((b) => b.pct === bodyFatPct)) errors.bodyType = "Please pick the one that looks most like you.";

  const weightLb = Number(str(r.weightLb));
  if (check("weight") && !(Number.isFinite(weightLb) && weightLb >= 90 && weightLb <= 500)) errors.weight = "Please enter your weight in pounds.";

  const rawAnswers = (r.answers && typeof r.answers === "object" ? r.answers : r) as Record<string, unknown>;
  const answers = {} as Record<ScoredId, string>;
  for (const q of QUESTIONS) {
    const v = str(rawAnswers[q.id]);
    if (q.options.some((o) => o.value === v)) answers[q.id] = v;
    else if (check(q.id)) errors[q.id] = "Please pick one.";
  }

  const rawContext = (r.context && typeof r.context === "object" ? r.context : r) as Record<string, unknown>;
  const context = {} as Record<ContextId, string>;
  for (const id of CONTEXT_IDS) {
    const v = str(rawContext[id]);
    if (CONTEXT[id].options.some((o) => o.value === v)) context[id] = v;
    else if (check(id)) errors[id] = "Please pick one.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  const source = str(r.source).slice(0, 60) || "Physique Audit";
  return { ok: true, data: { name, firstName: name.split(" ")[0], email, source, goal: goal as AuditInput["goal"], bodyFatPct, weightLb, answers, context } };
}

/* ───────── Scoring ───────── */

export type BottleneckKey = "lifting" | "overload" | "protein" | "weekends" | "consistency" | "recovery" | "movement" | "dialed";

export type AuditResult = {
  score: number; // out of 100
  verdict: string; // "Needs work" etc.
  areas: { key: AreaKey; label: string; score: number }[]; // each out of 10, same order as AREAS
  bottleneck: BottleneckKey;
  title: string; // "You're not pushing your lifts"
  why: string; // 1–2 sentences built from their answers
  fixes: string[]; // 3 steps for this week
  gaps: string[]; // up to 4 other weak spots: what's wrong, not how to fix it
  duration: string; // a line about how long they've been at it ("" when under 6 months)
  bottleneckArea: AreaKey | null;
  proteinG: number;
  bodyFatPct: number;
};

const pts = (id: ScoredId, value: string) => QUESTIONS.find((q) => q.id === id)?.options.find((o) => o.value === value)?.pts ?? 0;
export const answerLabel = (id: ScoredId, value: string) => QUESTIONS.find((q) => q.id === id)?.options.find((o) => o.value === value)?.label ?? value;

/** How much each bottleneck is costing them, 0 (fine) to 10 (bad). The highest wins; ties go to the first listed. */
function severities(a: Record<ScoredId, string>): [BottleneckKey, number][] {
  const pick = (v: string, map: Record<string, number>) => map[v] ?? 0;
  return [
    ["lifting", pick(a.liftDays, { "0": 10, "1-2": 7.5 })],
    ["protein", pick(a.protein, { no_idea: 9, try: 5.5 }) + (a.calories === "no_idea" ? 0.5 : 0)],
    ["overload", Math.max(pick(a.progress, { untracked: 8.5, no: 8.5, little: 4 }), pick(a.program, { wing: 6 }), pick(a.effort, { easy: 6 }))],
    ["weekends", pick(a.weekends, { off: 9, looser: 4 })],
    ["consistency", Math.max(pick(a.restarts, { "3+": 8.5, "1-2": 4 }), pick(a.weeks, { "0-1": 8.5, "2-3": 4 }))],
    ["recovery", Math.max(pick(a.sleep, { under6: 8, "6-7": 3.5 }), pick(a.drinks, { "7+": 8, "3-6": 3.5 }))],
    ["movement", pick(a.steps, { under4k: 7, unsure: 4.5, "4-7k": 3.5 }) + (a.cardio === "0" && a.steps !== "8k+" ? 0.5 : 0)],
  ];
}

const BOTTLENECK_AREA: Record<BottleneckKey, AreaKey | null> = {
  lifting: "training", overload: "training", protein: "nutrition", weekends: "nutrition",
  consistency: "consistency", recovery: "recovery", movement: "movement", dialed: null,
};

/** Short name used in emails: "Your bottleneck: <this>". */
export const BOTTLENECK_TITLES: Record<BottleneckKey, string> = {
  lifting: "You're not lifting enough to build muscle",
  overload: "Your lifts aren't going up",
  protein: "You're guessing on protein",
  weekends: "Your weekends erase your week",
  consistency: "You keep starting over",
  recovery: "You're not recovering",
  movement: "You barely move outside the gym",
  dialed: "You need a sharper plan, not more effort",
};

function whyFor(key: BottleneckKey, a: Record<ScoredId, string>, proteinG: number): string {
  switch (key) {
    case "lifting":
      return a.liftDays === "0"
        ? "You're not lifting right now. Without lifting, dieting just makes you a smaller version of the same shape. Muscle is what changes how you look."
        : "You lift 1 to 2 days a week. That's enough to stay the same, but not enough to build the muscle that fixes the skinny fat look.";
    case "overload":
      return a.progress === "untracked"
        ? "You show up, but you don't track your lifts. If you can't say what you lifted last week, you can't beat it, and a muscle that isn't pushed has no reason to grow."
        : "You show up, but your lifts haven't moved in 3 months. Same weights and same reps means the same body. This is the classic skinny fat trap: enough work to be tired, not enough to change.";
    case "protein":
      return a.protein === "no_idea"
        ? `You have no idea how much protein you eat. At your size you need about ${proteinG} g a day to build muscle while you lean out, and most guys who guess are far below that.`
        : `You try to eat a lot of protein, but you don't track it. "A lot" is usually half of what you need. Your number is about ${proteinG} g a day.`;
    case "weekends":
      return "You eat well Monday to Thursday, then the weekend goes off the rails. Two loose days can wipe out the whole week's progress, which is why you look the same month after month.";
    case "consistency":
      return a.restarts === "3+"
        ? "You've started over 3 or more times this year. Every restart puts you back at week one, so you never stay on a plan long enough for it to show."
        : "You only hit all your workouts about one week a month. No plan works at that rate. You don't need a better program, you need one you can actually repeat.";
    case "recovery":
      return a.sleep === "under6" && a.drinks === "7+"
        ? "You sleep under 6 hours and have 7 or more drinks a week. Muscle is built while you recover, and right now your body never gets the chance."
        : a.sleep === "under6"
          ? "You sleep under 6 hours a night. Short sleep makes you hungrier, weaker in the gym and slower to recover, so the work you put in doesn't pay off."
          : "You have 7 or more drinks a week. That's a lot of extra calories, worse sleep and slower recovery, and it's usually what keeps the belly fat around.";
    case "movement":
      return a.steps === "unsure"
        ? "You don't know how many steps you get, which usually means not many. An hour in the gym can't make up for sitting the other 23."
        : "You get under 4,000 steps a day. An hour in the gym can't make up for sitting the other 23, and low daily movement is the quiet reason belly fat sticks around.";
    case "dialed":
      return "You're doing most of the big things right, so there's no single leak to plug. From here, progress comes from precision: exact numbers, a program that builds week to week, and someone checking your work.";
  }
}

const FIXES: Record<BottleneckKey, (proteinG: number) => string[]> = {
  lifting: () => [
    "Lift 3 days this week. Put them in your calendar right now, like appointments.",
    "Keep it simple: one push day, one pull day, one leg day, 5 exercises each.",
    "Write down every weight and rep so you have something to beat next week.",
  ],
  overload: () => [
    "Write down every lift this week: exercise, weight and reps. Your phone's notes app is fine.",
    "Next week, beat each one by 1 rep or 5 lbs. That's the whole game.",
    "Stop each set 1 to 2 reps before you'd fail. If you could do 5 more, it was too light.",
  ],
  protein: (g) => [
    `Hit ${g} g of protein a day. Track just protein for 7 days, nothing else.`,
    "Get 40 to 50 g at every meal, starting with breakfast.",
    "Keep easy protein around: Greek yogurt, whey, chicken, eggs and lean beef.",
  ],
  weekends: () => [
    "Keep breakfast and lunch high-protein and light on Saturday and Sunday.",
    "Pick your one big meal or night out ahead of time, and enjoy it.",
    "Set a drink limit before you go out, not after the second one.",
  ],
  consistency: () => [
    "Pick 2 things you'll do no matter what: 3 workouts and your protein. Everything else is a bonus.",
    "Missed a day? Your next meal or next workout is the reset. Never \"Monday.\"",
    "Plan tomorrow's meals and workout tonight. Decisions made in the moment are where it breaks.",
  ],
  recovery: () => [
    "Set a bedtime that gets you 7 hours, and put your phone across the room.",
    "Cap drinks at 2 a night, and keep it to 2 nights this week.",
    "No caffeine after 2 p.m., so you actually fall asleep on time.",
  ],
  movement: () => [
    "Hit 8,000 steps a day this week. Check your phone, it's already counting.",
    "Walk 10 minutes after each meal. That alone gets most guys there.",
    "Take your calls and your podcasts on foot.",
  ],
  dialed: (g) => [
    `Lock in exact numbers: ${g} g of protein a day and a set calorie target.`,
    "Follow one written program for 12 weeks and beat your numbers every week.",
    "Take progress photos every 2 weeks, same light and same time, so you judge the mirror and not your mood.",
  ],
};

/** The questions each bottleneck is built from. Their weak answers are already covered by the bottleneck itself. */
const BOTTLENECK_QS: Record<BottleneckKey, ScoredId[]> = {
  lifting: ["liftDays"], overload: ["progress", "program", "effort"], protein: ["protein"], weekends: ["weekends"],
  consistency: ["restarts", "weeks"], recovery: ["sleep", "drinks"], movement: ["steps", "cardio"], dialed: [],
};

/** "Also holding you back": their weakest answers outside the bottleneck, worst first. Says what's wrong, not how to fix it. */
function gapsFor(a: Record<ScoredId, string>, bottleneck: BottleneckKey): string[] {
  const skip = BOTTLENECK_QS[bottleneck];
  return QUESTIONS.filter((q) => !skip.includes(q.id))
    .map((q) => q.options.find((o) => o.value === a[q.id]))
    .filter((o): o is Option => !!o?.gap)
    .sort((x, y) => x.pts - y.pts)
    .slice(0, 4)
    .map((o) => o.gap as string);
}

const DURATION: Record<string, string> = {
  "6-12m": "You've been at this for 6 to 12 months. If the plan was working, you'd see it by now.",
  "1-2y": "You've been at this for 1 to 2 years. That's long enough to know effort isn't the problem. The plan is.",
  "2y+": "You've been at this for more than 2 years. You don't need to try harder. You need to change what you're doing.",
};

/** What a quiz can't work out for them: shown on the results page and in the results email, above the coaching button. */
export const BEYOND_AUDIT = [
  "Your exact calories and macros for your body and your goal",
  "A training program that builds week to week",
  "Which of these to fix first, and what to leave alone for now",
  "What to change when the scale stops moving",
];

function verdictFor(score: number): string {
  if (score >= 85) return "Dialed in";
  if (score >= 70) return "Solid base";
  if (score >= 50) return "Leaving progress on the table";
  return "Needs work";
}

/** Daily protein target: 1 g per lb of their first target weight (see bodyComp in lib/macros.ts), kept between 130 and 200. */
export function proteinTarget(weightLb: number, bodyFatPct: number): number {
  const goal = bodyComp("male", weightLb, bodyFatPct)?.goalWeightLb ?? weightLb;
  return Math.round(Math.min(200, Math.max(130, goal)) / 5) * 5;
}

export function scoreAudit(input: Pick<AuditInput, "answers" | "weightLb" | "bodyFatPct"> & { context?: Partial<Record<ContextId, string>> }): AuditResult {
  const a = input.answers;
  const areas = AREAS.map(({ key, label }) => {
    const qs = QUESTIONS.filter((q) => q.area === key);
    const avg = qs.reduce((sum, q) => sum + pts(q.id, a[q.id]), 0) / qs.length;
    return { key, label, score: Math.round(avg * 10) / 10 };
  });
  const score = Math.round(AREAS.reduce((sum, ar, i) => sum + (areas[i].score / 10) * ar.weight, 0));

  let bottleneck: BottleneckKey = "dialed";
  let worst = 4.9; // nothing at 5 or above = no clear bottleneck
  for (const [key, sev] of severities(a)) if (sev > worst) [bottleneck, worst] = [key, sev];

  const proteinG = proteinTarget(input.weightLb, input.bodyFatPct);
  return {
    score,
    verdict: verdictFor(score),
    areas,
    bottleneck,
    title: BOTTLENECK_TITLES[bottleneck],
    why: whyFor(bottleneck, a, proteinG),
    fixes: FIXES[bottleneck](proteinG),
    gaps: gapsFor(a, bottleneck),
    duration: DURATION[input.context?.tryingFor ?? ""] ?? "",
    bottleneckArea: BOTTLENECK_AREA[bottleneck],
    proteinG,
    bodyFatPct: input.bodyFatPct,
  };
}

/** Colour band for a score out of 10: used by the bars on the results page and in the email. */
export function band(score: number): "low" | "mid" | "high" {
  return score < 5 ? "low" : score < 8 ? "mid" : "high";
}

/* ───────── Follow-up emails: the personal pieces ─────────
   The 5 follow-ups (day 2, 4, 7, 10, 14) are Resend templates "Physique Audit 1–5" (copies + generator in
   docs/email-templates/audit/). These pieces are sent with the event and filled into the templates. */

const SEQUENCE: Record<BottleneckKey, { firstStep: string; mistake: [string, string, string]; coaching: string }> = {
  lifting: {
    firstStep: "Don't overthink the program. Three days, about 45 minutes each. Showing up 3 times this week matters more than what's on the page.",
    mistake: [
      "The mistake: trying to diet your way out of skinny fat.",
      "When you cut calories without lifting, you lose fat and muscle together. You end up lighter, but the same shape. That's why the scale goes down and the mirror doesn't change.",
      "Lifting is the signal that tells your body to keep and build muscle while the fat comes off. Without it, nothing else in your plan works the way you want it to.",
    ],
    coaching: "I'd build you a training plan that fits the days you actually have, so lifting 3 times a week stops being a question.",
  },
  overload: {
    firstStep: "Open your notes app before your next workout. Write the exercise, the weight and the reps for every set. It takes 10 seconds between sets, and it's the difference between working out and training.",
    mistake: [
      "The mistake: confusing being tired with making progress.",
      "You can leave the gym sweaty and sore for years and never look different. Your body only builds muscle when you ask it to do more than last time. More weight, or more reps.",
      "If your bench was 135 for 8 three months ago and it's 135 for 8 today, your chest has no reason to be any bigger. It's that simple, and it's fixable in a week.",
    ],
    coaching: "I'd write your program and check your numbers every week, so you always know exactly what to beat.",
  },
  protein: {
    firstStep: "For the next 7 days, track only protein. Not calories, not carbs. Just get that one number right. Most guys are shocked how low they've been.",
    mistake: [
      "The mistake: thinking you eat \"a lot\" of protein.",
      "A chicken breast at dinner and a shake after the gym feels like a lot. It's about 70 grams. If you weigh 180, that's less than half of what you need.",
      "Low protein is why you can train hard and still look soft. Your body doesn't have the material to build muscle, and you stay hungry, so the snacking never stops.",
    ],
    coaching: "I'd set your exact protein and calorie numbers and build your meals around foods you already like.",
  },
  weekends: {
    firstStep: "This Saturday, eat the same breakfast and lunch you eat on a Tuesday. That one move saves most of the damage, and you still get your dinner or your night out.",
    mistake: [
      "The mistake: thinking 5 good days beat 2 bad ones.",
      "Say you eat 400 calories under your target Monday to Friday. That's 2,000 saved. One Friday night out, a big Saturday and a lazy Sunday can put back 3,000 without trying.",
      "So you did everything right for 5 days and still ended the week behind. It's not your metabolism. It's the math, and the weekend is where it breaks.",
    ],
    coaching: "I'd build your week so the weekend is planned for, drinks and dinners included, instead of being the thing that undoes it.",
  },
  consistency: {
    firstStep: "Shrink the plan until you can't fail it. Three workouts and your protein. If you hit those two things this week, the week was a win. Nothing else counts yet.",
    mistake: [
      "The mistake: all or nothing.",
      "You go hard for two weeks. Perfect diet, 6 workouts. Then you miss one day, feel like you blew it, and the whole thing falls apart until the next Monday.",
      "The guys who get lean aren't perfect. They just never quit after a bad day. A plan you follow 80% of the time for a year beats a perfect plan you follow for 2 weeks.",
    ],
    coaching: "I'd check in with you every week, so a missed day gets fixed in a day instead of turning into a missed month.",
  },
  recovery: {
    firstStep: "Pick your bedtime tonight and count back 7 hours from when you wake up. Set an alarm for 30 minutes before it. That's your cue to put the phone down.",
    mistake: [
      "The mistake: training hard and recovering like it doesn't matter.",
      "The gym is where you break muscle down. Sleep is where you build it back bigger. Cut the sleep short and you did the hard part for nothing.",
      "Short sleep and regular drinking also make you hungrier the next day and weaker in your next workout. So you eat more, lift less and wonder why nothing's changing.",
    ],
    coaching: "I'd build your training and nutrition around your real schedule, and we'd fix your sleep and drinking one small step at a time.",
  },
  movement: {
    firstStep: "Check your phone's step count for the last week. Whatever the average is, add 2,000 this week. A 10-minute walk after lunch and dinner gets you most of the way.",
    mistake: [
      "The mistake: counting on the gym to burn the fat.",
      "An hour of lifting burns less than you think. What you do in the other 23 hours matters more for fat loss, and most guys with desk days are barely moving.",
      "Walking is the easiest fat loss tool there is. It doesn't make you hungrier, it doesn't hurt your recovery, and it adds up fast.",
    ],
    coaching: "I'd set your steps, cardio and calories together, so you're not guessing how much is enough.",
  },
  dialed: {
    firstStep: "Write down your exact protein and calorie targets and hit them for 7 days straight. When the basics are already good, tighter numbers are where the next change comes from.",
    mistake: [
      "The mistake: doing more instead of doing it better.",
      "When you're already consistent and progress slows, the instinct is to add. More workouts, more cardio, fewer calories. That usually just makes you tired.",
      "At your level, the wins come from the details: the right calorie target, a program that builds on itself, and catching small drifts before they cost you a month.",
    ],
    coaching: "I'd find the small things you can't see from the inside and adjust your plan every week based on your numbers.",
  },
};

/** What goes to Resend with the event. Keys match the template variables (lower-case here, UPPER-CASE there). */
export function sequencePayload(input: AuditInput, r: AuditResult): Record<string, string> {
  const s = SEQUENCE[r.bottleneck];
  return {
    first_name: input.firstName,
    score: String(r.score),
    bottleneck: r.title,
    why: r.why,
    fix_1: r.fixes[0],
    fix_2: r.fixes[1],
    fix_3: r.fixes[2],
    first_step: s.firstStep,
    mistake_1: s.mistake[0],
    mistake_2: s.mistake[1],
    mistake_3: s.mistake[2],
    coaching: s.coaching,
    protein: String(r.proteinG),
  };
}

/** Pre-fills the coaching application (lib/application.ts) with what the audit already knows. */
export function applicationPrefill(input: AuditInput, r: AuditResult): { fullName: string; email: string; goal: string; obstacles: string[] } {
  const goal = input.goal === "skinny_fat" ? "recomp" : input.goal;
  const map: Record<BottleneckKey, string[]> = {
    lifting: ["training"], overload: ["training"], protein: ["nutrition"], weekends: ["nutrition", "consistency"],
    consistency: ["consistency"], recovery: ["consistency"], movement: ["time"], dialed: ["training", "nutrition"],
  };
  return { fullName: input.name, email: input.email, goal, obstacles: map[r.bottleneck] };
}

/* ───────── Emails sent by the website ───────── */

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const FONT = "font-family:Arial, Helvetica, sans-serif;";
const P = `margin-top:0;margin-bottom:16px;${FONT}font-size:16px;line-height:24px;color:#1f2328;`;
const FOOT = "You're getting this because you took the Physique Audit at vitalfusioncoaching.com.";
const BAND_COLOR = { low: "#d9534f", mid: "#d9a53a", high: "#5a8bb3" } as const;

/** "Your Physique Audit results" email, sent right away by /api/audit. */
export function auditEmail(input: AuditInput, r: AuditResult, siteUrl: string): { subject: string; html: string; text: string } {
  const applyUrl = `${siteUrl.replace(/\/$/, "")}/apply?source=physique-audit-email`;
  const name = esc(input.firstName || "there");
  const subject = `Your Physique Audit: ${r.score}/100`;
  const rows = r.areas
    .map((ar) => {
      const pct = Math.max(6, Math.round(ar.score * 10));
      const color = BAND_COLOR[band(ar.score)];
      return `<tr><td style="padding-top:7px;padding-bottom:7px;${FONT}font-size:15px;line-height:20px;color:#1f2328;" width="38%">${esc(ar.label)}</td>
<td style="padding-top:7px;padding-bottom:7px;" width="44%"><table cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#e6e9ee" style="background-color:#e6e9ee;border-radius:6px;"><tr><td width="${pct}%" height="10" bgcolor="${color}" style="background-color:${color};border-radius:6px;font-size:1px;line-height:1px;">&nbsp;</td><td style="font-size:1px;line-height:1px;">&nbsp;</td></tr></table></td>
<td align="right" style="padding-top:7px;padding-bottom:7px;${FONT}font-size:15px;line-height:20px;color:#1f2328;font-weight:bold;" width="18%">${ar.score % 1 ? ar.score.toFixed(1) : ar.score}/10</td></tr>`;
    })
    .join("\n");
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<title>Vital Fusion Coaching</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7" style="background-color:#f4f5f7;">
<tr><td align="center" style="padding-top:24px;padding-bottom:24px;padding-left:12px;padding-right:12px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:12px;padding-top:28px;padding-bottom:28px;padding-left:24px;padding-right:24px;">
<p style="${P}">Hi ${name},</p>
<p style="${P}">Here are your Physique Audit results.</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:18px;"><tr><td align="center" bgcolor="#0b0d12" style="background-color:#0b0d12;border-radius:12px;padding-top:22px;padding-bottom:20px;padding-left:16px;padding-right:16px;">
<p style="margin-top:0;margin-bottom:4px;${FONT}font-size:12px;line-height:16px;letter-spacing:2px;color:#8fbddf;font-weight:bold;">YOUR PHYSIQUE SCORE</p>
<p style="margin-top:0;margin-bottom:4px;${FONT}font-size:52px;line-height:56px;color:#ffffff;font-weight:bold;">${r.score}<span style="font-size:22px;color:#8d939e;">/100</span></p>
<p style="margin-top:0;margin-bottom:0;${FONT}font-size:15px;line-height:20px;color:#c9ced8;">${esc(r.verdict)}</p>
</td></tr></table>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:18px;"><tr><td bgcolor="#fbf6e9" style="background-color:#fbf6e9;border-left:4px solid #d9a53a;border-radius:8px;padding-top:14px;padding-bottom:14px;padding-left:16px;padding-right:16px;">
<p style="margin-top:0;margin-bottom:4px;${FONT}font-size:12px;line-height:16px;letter-spacing:1.5px;color:#8a6a1c;font-weight:bold;">YOUR #1 BOTTLENECK</p>
<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:19px;line-height:25px;color:#1f2328;font-weight:bold;">${esc(r.title)}</p>
<p style="margin-top:0;margin-bottom:0;${FONT}font-size:15px;line-height:23px;color:#1f2328;">${esc(r.why)}</p>
</td></tr></table>
<p style="margin-top:0;margin-bottom:6px;${FONT}font-size:16px;line-height:24px;color:#1f2328;font-weight:bold;">Your 5 areas</p>
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:18px;">
${rows}
</table>
<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;font-weight:bold;">Fix it this week</p>
${r.fixes.map((f, i) => `<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;">${i + 1}. ${esc(f)}</p>`).join("\n")}
<p style="margin-top:16px;margin-bottom:16px;${FONT}font-size:16px;line-height:24px;color:#1f2328;"><strong>Your protein target:</strong> ${r.proteinG} g a day.</p>
<p style="${P}">Don't try to fix everything at once. Fix this one thing first, and I'll check in with you in a couple of days.</p>
${r.gaps.length ? `<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;font-weight:bold;">Also holding you back</p>
${r.gaps.map((g) => `<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;">&bull; ${esc(g)}</p>`).join("\n")}
<p style="margin-top:8px;margin-bottom:16px;${FONT}font-size:16px;line-height:24px;color:#1f2328;">These come after your bottleneck. Fixing them in the right order matters as much as fixing them.</p>` : ""}
<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;font-weight:bold;">What a quiz can't build for you</p>
${BEYOND_AUDIT.map((g) => `<p style="margin-top:0;margin-bottom:8px;${FONT}font-size:16px;line-height:24px;color:#1f2328;">&bull; ${esc(g)}</p>`).join("\n")}
<p style="margin-top:8px;margin-bottom:16px;${FONT}font-size:16px;line-height:24px;color:#1f2328;">That's what I do with my clients. Want me to build the full plan around your results?</p>
<table cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;"><tr><td bgcolor="#5a8bb3" style="background-color:#5a8bb3;border-radius:10px;">
<a href="${applyUrl}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:24px;padding-right:24px;${FONT}font-size:16px;line-height:20px;font-weight:bold;color:#ffffff;text-decoration:none;">Apply for 1:1 coaching &rarr;</a>
</td></tr></table>
<p style="margin-top:0;margin-bottom:0;${FONT}font-size:16px;line-height:24px;color:#1f2328;">Tyler</p>
</td></tr>
<tr><td align="center" style="padding-top:16px;padding-bottom:0;padding-left:12px;padding-right:12px;">
<p style="margin-top:0;margin-bottom:0;${FONT}font-size:12px;line-height:18px;color:#8d939e;">Vital Fusion Coaching &middot; 1802 Charolais Court, Bel Air, MD 21015<br>${FOOT}<br>${esc(AUDIT.disclaimer)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = [
    `Hi ${input.firstName || "there"},`,
    "",
    "Here are your Physique Audit results.",
    "",
    `Your physique score: ${r.score}/100 (${r.verdict})`,
    "",
    `Your #1 bottleneck: ${r.title}`,
    r.why,
    "",
    "Your 5 areas:",
    ...r.areas.map((ar) => `- ${ar.label}: ${ar.score}/10`),
    "",
    "Fix it this week:",
    ...r.fixes.map((f, i) => `${i + 1}. ${f}`),
    "",
    `Your protein target: ${r.proteinG} g a day.`,
    "",
    "Don't try to fix everything at once. Fix this one thing first, and I'll check in with you in a couple of days.",
    "",
    ...(r.gaps.length ? ["Also holding you back:", ...r.gaps.map((g) => `- ${g}`), "These come after your bottleneck. Fixing them in the right order matters as much as fixing them.", ""] : []),
    "What a quiz can't build for you:",
    ...BEYOND_AUDIT.map((g) => `- ${g}`),
    "",
    `That's what I do with my clients. Want me to build the full plan around your results? Apply for 1:1 coaching: ${applyUrl}`,
    "",
    "Tyler",
    "",
    "Vital Fusion Coaching · 1802 Charolais Court, Bel Air, MD 21015",
    FOOT,
    AUDIT.disclaimer,
  ].join("\n");
  return { subject, html, text };
}

/** Heads-up to the coach for each new audit: score, bottleneck and every answer. */
export function coachAuditEmail(input: AuditInput, r: AuditResult): { subject: string; html: string; text: string } {
  const subject = `New Physique Audit lead: ${input.name} (${r.score}/100)`;
  const goal = AUDIT_GOALS.find((g) => g.value === input.goal)?.label ?? input.goal;
  const lines = [
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Source: ${input.source}`,
    `Score: ${r.score}/100 (${r.verdict})`,
    `Bottleneck: ${r.title}`,
    `Goal: ${goal}`,
    `Weight: ${input.weightLb} lb, about ${input.bodyFatPct}% body fat`,
    `Protein target given: ${r.proteinG} g`,
    "",
    ...r.areas.map((ar) => `${ar.label}: ${ar.score}/10`),
    "",
    ...CONTEXT_IDS.map((id) => `${CONTEXT[id].q} ${CONTEXT[id].options.find((o) => o.value === input.context[id])?.label ?? ""}`),
    ...QUESTIONS.map((q) => `${q.q} ${answerLabel(q.id, input.answers[q.id])}`),
  ];
  const html = `<div style="font-family:Arial, Helvetica, sans-serif;font-size:15px;line-height:22px;color:#1f2328">${lines.map((l) => (l ? `<p style="margin:0 0 6px">${esc(l)}</p>` : `<p style="margin:0 0 6px">&nbsp;</p>`)).join("")}<p style="margin:12px 0 0;color:#8d939e">They saw their results and are in the Physique Audit follow-up emails.</p></div>`;
  return { subject, html, text: lines.join("\n") };
}
