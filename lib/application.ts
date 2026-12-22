// Single source of truth for the coaching application: the questions, the
// allowed answers, and server-side validation. The form, the API route and the
// email all read from here, so a question only needs editing in one place.

export const AGE_RANGES = ["Under 25", "25-34", "35-44", "45-54", "55+"] as const;

export const FITNESS_LEVELS = [
  {
    value: "beginner",
    label: "I'm new to working out, but eager to learn.",
  },
  {
    value: "intermediate",
    label: "I know the basics and have been working out for a while. I just need guidance to reach my goals.",
  },
  {
    value: "advanced",
    label: "I'm experienced in the gym, but want to reach my full potential.",
  },
] as const;

export const GOALS = [
  { value: "lose_fat", label: "Lose fat" },
  { value: "build_muscle", label: "Build muscle" },
  { value: "recomp", label: "Recomp", detail: "Lose fat and build muscle at the same time" },
  { value: "back_in_shape", label: "Get back in shape" },
] as const;

/** "What's gotten in the way before?" (replaced "What do you need help with?", Nov 2026). */
export const OBSTACLES = [
  { value: "time", label: "Not enough time" },
  { value: "consistency", label: "Staying consistent" },
  { value: "nutrition", label: "Not knowing what to eat" },
  { value: "training", label: "Not knowing what to do in the gym" },
  { value: "motivation", label: "Motivation" },
  { value: "other", label: "Other" },
] as const;

/** "Are you willing to invest?" asked just before the contact details (Dec 2026). */
export const INVEST_OPTIONS = [
  { value: "yes", label: "Yes, I am in a position to invest in my success" },
  { value: "maybe", label: "Seriously considering it, need to understand more first" },
  { value: "no", label: "Not in a position to invest in my success right now" },
] as const;

export type AgeRange = (typeof AGE_RANGES)[number];
export type FitnessLevel = (typeof FITNESS_LEVELS)[number]["value"];
export type Goal = (typeof GOALS)[number]["value"];
export type Obstacle = (typeof OBSTACLES)[number]["value"];
export type Invest = (typeof INVEST_OPTIONS)[number]["value"];

export interface Application {
  fullName: string;
  email: string;
  ageRange: AgeRange;
  fitnessLevel: FitnessLevel;
  goal: Goal;
  /** Optional extra detail they typed under their goal. */
  goalDetails: string;
  obstacles: Obstacle[];
  /** What they typed when "Other" is selected ("" otherwise). */
  otherObstacle: string;
  whyNow: string;
  /** Whether they'd invest in coaching right now if it's the right fit. */
  invest: Invest;
  phone: string;
  /** Instagram or Facebook: "@handle" when it looks like a handle, otherwise what they typed (a name or a link). */
  instagram: string;
  source: string;
}

export type FieldErrors = Partial<Record<keyof Application, string>>;

export type ValidationResult =
  | { ok: true; data: Application }
  | { ok: false; errors: FieldErrors };

const LIMITS = { short: 120, long: 2000 };

/**
 * Which fields belong to each step of the multi-step form, in order. Name and email come first so an
 * unfinished application is still saved as a partial lead (see app/api/apply/partial).
 */
export const STEPS: (keyof Application)[][] = [
  ["fullName", "email"],
  ["ageRange"],
  ["fitnessLevel"],
  ["goal", "goalDetails"],
  ["obstacles", "otherObstacle"],
  ["whyNow"],
  ["invest"],
  ["phone", "instagram"],
];

/** The question text for each step (used by the form and the coach emails). */
export const QUESTIONS = {
  contact: "First things first, who am I talking to?",
  contactHint: "", // hint under the first question; "" hides it
  ageRange: "What is your age range?",
  fitnessLevel: "What best describes your current level of fitness?",
  goal: "What's your main goal?",
  obstacles: "What's gotten in the way before?",
  whyNow: "What would hitting this goal change for you?",
  invest:
    "Obviously coaching is a financial investment. If everything was a perfect fit and you were 100% confident that this is the right solution for you, are you in a position to invest into your healthiest quality of life?",
  phone: "Last step! What's the best number to reach you?",
} as const;

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

const HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const SOCIAL_MAX = 80;

/** True when the saved Instagram/Facebook answer is a plain handle ("@name"), not a full name or a link. */
export function isHandle(social: string): boolean {
  return HANDLE.test(social.replace(/^@+/, ""));
}

/** Instagram or Facebook answer: "@handle" for a handle; a name or profile link is kept as typed. */
export function cleanSocial(v: unknown): string {
  const typed = str(v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  const bare = typed.replace(/^@+/, "");
  if (!bare) return "";
  return HANDLE.test(bare) ? `@${bare}` : typed;
}

export function labelFor(
  list: readonly { value: string; label: string }[],
  value: string,
): string {
  return list.find((o) => o.value === value)?.label ?? value;
}

/** "Lose fat", or "Lose fat: down 20 lbs before summer" when they added details. */
export function goalText(goal: string, details: string): string {
  const label = goal ? labelFor(GOALS, goal) : "";
  return [label, details].filter(Boolean).join(": ");
}

/** "Not enough time, Other (sleep)" */
export function obstaclesText(obstacles: readonly string[], other: string): string {
  return obstacles
    .map((o) => (o === "other" && other ? `Other (${other})` : labelFor(OBSTACLES, o)))
    .join(", ");
}

/** Validates untrusted input (from the browser) into a clean Application. */
export function validateApplication(input: unknown): ValidationResult {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const fullName = str(raw.fullName);
  if (fullName.length < 2 || fullName.length > LIMITS.short)
    errors.fullName = "Please enter your full name.";

  const email = str(raw.email).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
    errors.email = "Please enter a valid email address.";

  const ageRange = str(raw.ageRange);
  if (!(AGE_RANGES as readonly string[]).includes(ageRange))
    errors.ageRange = "Please choose your age range.";

  const fitnessLevel = str(raw.fitnessLevel);
  if (!FITNESS_LEVELS.some((l) => l.value === fitnessLevel))
    errors.fitnessLevel = "Please choose your current fitness level.";

  const goal = str(raw.goal);
  if (!GOALS.some((g) => g.value === goal)) errors.goal = "Please choose your main goal.";

  const goalDetails = str(raw.goalDetails);
  if (goalDetails.length > LIMITS.long) errors.goalDetails = "Please keep this shorter.";

  const obstacles = Array.isArray(raw.obstacles)
    ? [...new Set(raw.obstacles.map(str))].filter((a) => OBSTACLES.some((h) => h.value === a))
    : [];
  if (obstacles.length === 0) errors.obstacles = "Please select at least one.";

  let otherObstacle = str(raw.otherObstacle);
  if (obstacles.includes("other")) {
    if (otherObstacle.length < 2) errors.otherObstacle = "Tell us what else has gotten in the way.";
    else if (otherObstacle.length > 300) errors.otherObstacle = "Please keep this shorter.";
  } else {
    otherObstacle = "";
  }

  const whyNow = str(raw.whyNow);
  if (whyNow.length < 3) errors.whyNow = "Tell us what it would change for you.";
  else if (whyNow.length > LIMITS.long) errors.whyNow = "Please keep this shorter.";

  const phone = str(raw.phone);
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15)
    errors.phone = "Please enter a valid phone number.";

  const invest = str(raw.invest);
  if (!INVEST_OPTIONS.some((o) => o.value === invest)) errors.invest = "Please choose one.";

  const instagram = cleanSocial(raw.instagram);
  if (instagram.length > SOCIAL_MAX) errors.instagram = "Please keep this shorter.";

  const source = str(raw.source).slice(0, 60) || "Main Website";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      fullName,
      email,
      ageRange: ageRange as AgeRange,
      fitnessLevel: fitnessLevel as FitnessLevel,
      goal: goal as Goal,
      goalDetails,
      obstacles: obstacles as Obstacle[],
      otherObstacle,
      whyNow,
      invest: invest as Invest,
      phone,
      instagram,
      source,
    },
  };
}

/** Whatever someone has answered so far, cleaned up (unknown answers dropped, text trimmed and capped). */
export type PartialApplication = Partial<Omit<Application, "obstacles">> & { obstacles?: Obstacle[] } & {
  fullName: string;
  email: string;
};

export function cleanPartial(input: unknown): PartialApplication | null {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const fullName = str(raw.fullName).slice(0, LIMITS.short);
  const email = str(raw.email).toLowerCase();
  if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return null;
  const out: PartialApplication = { fullName, email };
  const ageRange = str(raw.ageRange);
  if ((AGE_RANGES as readonly string[]).includes(ageRange)) out.ageRange = ageRange as AgeRange;
  const fitnessLevel = str(raw.fitnessLevel);
  if (FITNESS_LEVELS.some((l) => l.value === fitnessLevel)) out.fitnessLevel = fitnessLevel as FitnessLevel;
  const goal = str(raw.goal);
  if (GOALS.some((g) => g.value === goal)) out.goal = goal as Goal;
  const goalDetails = str(raw.goalDetails).slice(0, LIMITS.long);
  if (goalDetails) out.goalDetails = goalDetails;
  if (Array.isArray(raw.obstacles)) {
    const obs = [...new Set(raw.obstacles.map(str))].filter((a) => OBSTACLES.some((h) => h.value === a)) as Obstacle[];
    if (obs.length) out.obstacles = obs;
  }
  const otherObstacle = str(raw.otherObstacle).slice(0, 300);
  if (otherObstacle && out.obstacles?.includes("other")) out.otherObstacle = otherObstacle;
  const whyNow = str(raw.whyNow).slice(0, LIMITS.long);
  if (whyNow) out.whyNow = whyNow;
  const invest = str(raw.invest);
  if (INVEST_OPTIONS.some((o) => o.value === invest)) out.invest = invest as Invest;
  const phone = str(raw.phone).slice(0, 30);
  if (phone) out.phone = phone;
  const social = cleanSocial(raw.instagram);
  if (social && social.length <= SOCIAL_MAX) out.instagram = social;
  out.source = str(raw.source).slice(0, 60) || "Main Website";
  return out;
}

/** Turns a ?source=instagram style tag into a readable label. */
export function sourceLabel(param: string | null | undefined): string {
  const clean = (param ?? "").replace(/[^a-z0-9 _-]/gi, "").trim();
  if (!clean) return "Main Website";
  return clean
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 60);
}
