import { ALL_FOODS, AVOID_OPTIONS, cleanFoodText, fillFoods } from "./foods";
// Macro quiz: the questions' answer options, input validation, and the
// calorie/macro math. Pure functions only, so the browser (instant results)
// and the server (emails + Google Sheet) compute exactly the same numbers.

export const SEXES = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;

export const ACTIVITY_LEVELS = [
  { value: "sedentary", label: "Mostly sitting", detail: "Desk job, little to no exercise", factor: 1.2 },
  { value: "light", label: "Lightly active", detail: "1–3 workouts a week", factor: 1.375 },
  { value: "moderate", label: "Active", detail: "3–5 workouts a week", factor: 1.55 },
  { value: "very", label: "Very active", detail: "6–7 hard workouts a week or a physical job", factor: 1.725 },
] as const;

export const GOALS = [
  { value: "lose", label: "Lose fat", detail: "Drop body fat and keep your muscle" },
  { value: "muscle", label: "Build muscle", detail: "Get bigger and stronger" },
  { value: "recomp", label: "Recomp", detail: "Lose fat and build muscle for that toned look", badge: "New", gold: true },
] as const;

/**
 * Body-type pictures for the recomp path: they pick the one that looks most like them.
 * `pct` is the estimated body fat, `target` the next leaner level their first goal is based on.
 */
export const BODY_TYPES = {
  male: [
    { pct: 12, label: "Visible abs", target: 10 },
    { pct: 15, label: "Lean", target: 12 },
    { pct: 18, label: "Fit", target: 15 },
    { pct: 22, label: "Average", target: 18 },
    { pct: 25, label: "Soft", target: 20 },
    { pct: 30, label: "Heavier", target: 25 },
  ],
  female: [
    { pct: 18, label: "Very lean", target: 16 },
    { pct: 22, label: "Lean", target: 19 },
    { pct: 25, label: "Fit", target: 22 },
    { pct: 30, label: "Average", target: 25 },
    { pct: 35, label: "Soft", target: 30 },
    { pct: 40, label: "Heavier", target: 35 },
  ],
} as const;

export interface BodyComp {
  bodyFatPct: number;
  targetPct: number;
  leanLb: number;
  fatLb: number;
  /** What they'd weigh at the target body fat if they keep the muscle they have. */
  goalWeightLb: number;
  fatToLoseLb: number;
}

/** Estimated body composition from the picture they picked. Null when the pick isn't valid. */
export function bodyComp(sex: string, weightLb: number, pct: number): BodyComp | null {
  const t = (BODY_TYPES[sex as keyof typeof BODY_TYPES] ?? []).find((b) => b.pct === pct);
  if (!t || !Number.isFinite(weightLb)) return null;
  const lean = weightLb * (1 - pct / 100);
  const goalWeightLb = Math.round(lean / (1 - t.target / 100));
  const fatLb = Math.round((weightLb * pct) / 100);
  return {
    bodyFatPct: pct,
    targetPct: t.target,
    leanLb: Math.round(weightLb) - fatLb,
    fatLb,
    goalWeightLb,
    fatToLoseLb: Math.max(0, Math.round(weightLb) - goalWeightLb),
  };
}

/** How hard to diet. `deficit` is the share of maintenance calories cut. */
export const PACES = [
  { value: "steady", label: "Steady & sustainable", detail: "About 0.5 lb a week. Easiest to stick to, and you keep the most energy.", deficit: 0.12, badge: "" },
  { value: "balanced", label: "Balanced", detail: "About 1 lb a week. Noticeable progress without feeling deprived.", deficit: 0.2, badge: "Most popular" },
  { value: "aggressive", label: "Aggressive", detail: "About 1.5 lb or more a week. Fastest results, but takes the most discipline.", deficit: 0.25, badge: "" },
] as const;

export const TRYING_FOR = [
  { value: "lt6m", label: "Less than 6 months", phrase: "" },
  { value: "6to12m", label: "6–12 months", phrase: "6–12 months" },
  { value: "1to3y", label: "1–3 years", phrase: "1–3 years" },
  { value: "3yplus", label: "3+ years", phrase: "more than 3 years" },
] as const;

const ALL = ["lose", "muscle", "recomp"] as const;
const CUT = ["lose", "recomp"] as const;
const BULK = ["muscle"] as const;

/** Every obstacle option. `goals` says which goal's quiz shows it. */
export const OBSTACLES = [
  {
    value: "consistency",
    label: "Staying consistent",
    phrase: "staying consistent",
    goals: ALL,
    tip: "Aim for 80%, not perfect. Hitting your protein and calories most days beats a perfect week followed by quitting.",
  },
  {
    value: "weekends",
    label: "Weekends & social events",
    phrase: "weekends",
    goals: CUT,
    tip: "Plan your weekends ahead: keep earlier meals high-protein and simple so you have room for the dinner or drinks you actually care about.",
  },
  {
    value: "cravings",
    label: "Cravings & snacking",
    phrase: "cravings",
    goals: CUT,
    tip: "Most cravings come from too little protein and fiber. Hit your protein target and add a fruit or vegetable to every meal.",
  },
  {
    value: "food",
    label: "Not knowing what to eat",
    phrase: "knowing what to eat",
    goals: CUT,
    tip: "Build every meal the same way: a palm-size protein, a fist-size carb, and a big handful of fruit or vegetables. Start with the meals below.",
  },
  {
    value: "protein",
    label: "Not getting enough protein",
    phrase: "getting enough protein",
    goals: BULK,
    tip: "Get 30–50g of protein at every meal. {protein:4} make your daily target easy.",
  },
  {
    value: "eatingEnough",
    label: "Not eating enough",
    phrase: "eating enough",
    goals: BULK,
    tip: "Add easy calories you don't have to chew much: {calories:4}, plus a shake between meals.",
  },
  {
    value: "gym",
    label: "Getting to the gym",
    phrase: "getting to the gym",
    goals: BULK,
    tip: "Pick 3 set training days and treat them like appointments. Three focused hours a week is plenty to build muscle.",
  },
  {
    value: "program",
    label: "Not knowing what to do in the gym",
    phrase: "knowing what to do in the gym",
    goals: BULK,
    tip: "Build around a few big lifts (squats, presses, rows, deadlifts) and add a little weight or one rep each week. Progress beats variety.",
  },
  {
    value: "busy",
    label: "Busy schedule",
    phrase: "a busy schedule",
    goals: ALL,
    tip: "Cook protein in bulk twice a week ({bulk:3}) so a good meal is 5 minutes away, not 45.",
  },
  {
    value: "accountability",
    label: "No accountability",
    phrase: "staying accountable",
    goals: CUT,
    tip: "Weigh in at least 3 mornings a week and watch your weekly average, not single days. Seeing the trend keeps you honest.",
  },
] as const;

/** The obstacle options shown for a goal. */
export function obstaclesFor(goal: string) {
  return OBSTACLES.filter((o) => (o.goals as readonly string[]).includes(goal));
}

export type Sex = (typeof SEXES)[number]["value"];
export type Activity = (typeof ACTIVITY_LEVELS)[number]["value"];
export type Goal = (typeof GOALS)[number]["value"];
export type Pace = (typeof PACES)[number]["value"];
export type TryingFor = (typeof TRYING_FOR)[number]["value"];
export type Obstacle = (typeof OBSTACLES)[number]["value"];

export interface QuizInput {
  sex: Sex;
  age: number;
  heightFt: number;
  heightIn: number;
  weightLb: number;
  goalWeightLb: number;
  /** Recomp only: estimated body fat % from the body-type picture they picked (0 otherwise). */
  bodyFatPct: number;
  activity: Activity;
  goal: Goal;
  pace: Pace | ""; // only for "lose"
  tryingFor: TryingFor;
  obstacles: Obstacle[];
  likes: string[]; // tapped favourite foods (see lib/foods.ts)
  likesOther: string; // anything else they love, typed
  avoid: string[]; // tapped foods they don't eat
  avoidOther: string; // allergies or anything else, typed
  name: string;
  email: string;
  source: string;
}

export type QuizErrors = Partial<Record<keyof QuizInput, string>>;

// Rules agreed with the coach.
export const RULES = {
  proteinPerLb: 0.9,
  proteinPerLbMuscle: 1.0, // build-muscle plans get 1 g per lb
  proteinMax: 180,
  fatPerLb: 0.35,
  fatPerLbMuscle: 0.42, // build-muscle plans get a little more fat
  fatMax: 80,
  fatMaxHeavier: 100, // only allowed if carbs stay at or above carbMin
  carbMin: 100,
  fatFloorPerLb: 0.25, // how low fat may go to protect the carb minimum
  fatFloorMin: 40, // fat never goes below this, under any circumstances
  fiberPer1000: 14,
  calorieFloor: { male: 1500, female: 1200 },
  maxDailyDeficit: 1000,
  muscleSurplus: 200,
  // Recomp: small deficit, high protein, lower fat, the rest carbs.
  recompDeficit: 200,
  recompProteinPerLb: 1.0,
  recompProteinMax: 200,
  recompFatPerLb: 0.3,
  recompFatMin: 40,
  recompFatMax: 90,
  minAge: 13,
  adultAge: 18,
  // 16–17-year-olds who want fat loss get a normal deficit at the pace they pick. Under 16 stays at maintenance.
  teenDeficitAge: 16,
};

const lbToKg = (lb: number) => lb * 0.45359237;
const inToCm = (inches: number) => inches * 2.54;
const round10 = (n: number) => Math.round(n / 10) * 10;

export interface MacroResults {
  bmr: number;
  maintenance: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  /** Weekly change in lb implied by the calorie target (negative = loss). */
  weeklyChangeLb: number;
  /** Weeks to reach goal weight; null when not applicable. */
  weeksToGoal: number | null;
  /** True when someone under 16 asked for fat loss and was kept at maintenance. */
  minorAtMaintenance: boolean;
  /** True when a 16–17-year-old asked for fat loss (they get a deficit, plus a note to not go lower). */
  teenGentle: boolean;
  /** True when the calorie floor raised the target. */
  floorApplied: boolean;
  bmi: number;
}

export function calculate(q: Pick<QuizInput, "sex" | "age" | "heightFt" | "heightIn" | "weightLb" | "goalWeightLb" | "activity" | "goal" | "pace">): MacroResults {
  const kg = lbToKg(q.weightLb);
  const cm = inToCm(q.heightFt * 12 + q.heightIn);
  const bmr = 10 * kg + 6.25 * cm - 5 * q.age + (q.sex === "male" ? 5 : -161);
  const factor = ACTIVITY_LEVELS.find((a) => a.value === q.activity)?.factor ?? 1.2;
  const maintenance = round10(bmr * factor);
  const heightM = cm / 100;
  const bmi = kg / (heightM * heightM);

  const isMinor = q.age < RULES.adultAge;
  const wantsLoss = q.goal === "lose";
  const isRecomp = q.goal === "recomp";
  const minorAtMaintenance = (wantsLoss || isRecomp) && q.age < RULES.teenDeficitAge;
  const teenGentle = (wantsLoss || isRecomp) && isMinor && !minorAtMaintenance;

  let calories = maintenance;
  let floorApplied = false;
  if (q.goal === "muscle") {
    calories = maintenance + RULES.muscleSurplus;
  } else if ((wantsLoss || isRecomp) && !minorAtMaintenance) {
    const pct = PACES.find((p) => p.value === q.pace)?.deficit ?? PACES[1].deficit;
    const deficit = isRecomp ? RULES.recompDeficit : Math.min(maintenance * pct, RULES.maxDailyDeficit);
    calories = round10(maintenance - deficit);
    const floor = RULES.calorieFloor[q.sex];
    if (calories < floor) {
      // Never prescribe below the floor, and never above maintenance.
      calories = Math.min(floor, maintenance);
      floorApplied = true;
    }
  }

  // People with obesity who want fat loss: base protein & fat on goal weight
  // (a standard "adjusted weight" approach) so the numbers stay realistic.
  const useGoalWeight = wantsLoss && bmi >= 30 && q.goalWeightLb > 0 && q.goalWeightLb < q.weightLb;
  const baseLb = useGoalWeight ? q.goalWeightLb : q.weightLb;

  const proteinPerLb = q.goal === "muscle" ? RULES.proteinPerLbMuscle : RULES.proteinPerLb;
  let protein = Math.min(Math.round(baseLb * proteinPerLb), RULES.proteinMax);
  const carbsFor = (p: number, f: number) => Math.floor((calories - p * 4 - f * 9) / 4);

  const fatIdeal = baseLb * (q.goal === "muscle" ? RULES.fatPerLbMuscle : RULES.fatPerLb);
  let fat = Math.round(Math.min(fatIdeal, RULES.fatMax));
  // Heavier people may go up to 100 g of fat, but only if carbs stay ≥ the minimum.
  if (fatIdeal > RULES.fatMax) {
    const heavier = Math.round(Math.min(fatIdeal, RULES.fatMaxHeavier));
    if (carbsFor(protein, heavier) >= RULES.carbMin) fat = heavier;
  }
  // Protect the carb minimum by lowering fat (down to a healthy floor).
  if (carbsFor(protein, fat) < RULES.carbMin) {
    const fatFloor = Math.max(RULES.fatFloorMin, Math.round(baseLb * RULES.fatFloorPerLb));
    const fatForMinCarbs = Math.floor((calories - protein * 4 - RULES.carbMin * 4) / 9);
    fat = Math.max(fatFloor, Math.min(fat, fatForMinCarbs));
  }
  // Hard floor: fat is never below 40 g (e.g. lighter people whose 0.35 g/lb is under 40).
  fat = Math.max(fat, RULES.fatFloorMin);
  // Recomp has its own simple rules: 1 g protein per lb (max 200), 0.3 g fat per lb (40–90), rest carbs.
  if (isRecomp) {
    protein = Math.min(Math.round(q.weightLb * RULES.recompProteinPerLb), RULES.recompProteinMax);
    fat = Math.min(RULES.recompFatMax, Math.max(RULES.recompFatMin, Math.round(q.weightLb * RULES.recompFatPerLb)));
  }
  const carbs = Math.max(0, carbsFor(protein, fat));
  const fiber = Math.round((calories / 1000) * RULES.fiberPer1000);

  const weeklyChangeLb = ((calories - maintenance) * 7) / 3500;
  let weeksToGoal: number | null = null;
  if ((wantsLoss || isRecomp) && !minorAtMaintenance && weeklyChangeLb < 0 && q.goalWeightLb < q.weightLb) {
    weeksToGoal = Math.ceil((q.weightLb - q.goalWeightLb) / -weeklyChangeLb);
  } else if (q.goal === "muscle" && weeklyChangeLb > 0 && q.goalWeightLb > q.weightLb) {
    weeksToGoal = Math.ceil((q.goalWeightLb - q.weightLb) / weeklyChangeLb);
  }

  return {
    bmr: Math.round(bmr),
    maintenance,
    calories,
    protein,
    carbs,
    fat,
    fiber,
    weeklyChangeLb: Math.round(weeklyChangeLb * 10) / 10,
    weeksToGoal,
    minorAtMaintenance,
    teenGentle,
    floorApplied,
    bmi: Math.round(bmi * 10) / 10,
  };
}

/** Date they could reach their goal weight, from today. */
export function goalDate(weeks: number, from: Date = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + weeks * 7);
  return d;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}

/** Hot / Warm / Cold, for sorting leads in the Google Sheet. */
export function leadRating(q: Pick<QuizInput, "tryingFor" | "obstacles">): "Hot" | "Warm" | "Cold" {
  const longTime = q.tryingFor === "1to3y" || q.tryingFor === "3yplus";
  if (longTime && q.obstacles.length >= 2) return "Hot";
  if (q.tryingFor === "lt6m") return "Cold";
  return "Warm";
}

function joinPhrases(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/** The short "reality" check, written from their own answers. */
export const REALITY_PUNCH = "The numbers were never the hard part. Sticking to them is.";

export function realityContext(q: Pick<QuizInput, "tryingFor" | "obstacles">): string {
  const phrases = OBSTACLES.filter((o) => q.obstacles.includes(o.value)).map((o) => o.phrase);
  const obstacleText = phrases.length ? joinPhrases(phrases.slice(0, 3)) : "";
  const time = TRYING_FOR.find((t) => t.value === q.tryingFor)?.phrase ?? "";
  const label = phrases.length > 1 ? "Biggest struggles" : "Biggest struggle";
  const parts: string[] = [];
  if (time) parts.push(`You've been at this for ${time}.`);
  if (obstacleText) parts.push(`${label}: ${obstacleText}.`);
  return parts.join(" ");
}

export function realityMessage(q: Pick<QuizInput, "tryingFor" | "obstacles">): string {
  return [realityContext(q), REALITY_PUNCH].filter(Boolean).join(" ");
}

/** Tips for the obstacles they picked (max 2). */
export function tipsFor(obstacles: Obstacle[], avoid: readonly string[] = []): { label: string; tip: string }[] {
  return OBSTACLES.filter((o) => obstacles.includes(o.value))
    .slice(0, 2)
    .map((o) => ({ label: o.label, tip: fillFoods(o.tip, avoid) }));
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}
function num(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : NaN;
}

/** Validates untrusted input. `partial` limits checks to the given fields (for per-step checks). */
export function validateQuiz(
  input: unknown,
  only?: (keyof QuizInput)[],
): { ok: true; data: QuizInput } | { ok: false; errors: QuizErrors } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: QuizErrors = {};
  const check = (k: keyof QuizInput) => !only || only.includes(k);

  const sex = str(raw.sex) as Sex;
  if (check("sex") && !SEXES.some((s) => s.value === sex)) errors.sex = "Please choose one.";

  const age = Math.round(num(raw.age));
  if (check("age")) {
    if (!Number.isFinite(age)) errors.age = "Please enter your age.";
    else if (age < RULES.minAge) errors.age = `This calculator is for ages ${RULES.minAge} and up.`;
    else if (age > 100) errors.age = "Please enter a valid age.";
  }

  const heightFt = Math.round(num(raw.heightFt));
  const heightIn = num(raw.heightIn);
  const hIn = Number.isFinite(heightIn) ? heightIn : 0;
  if (check("heightFt")) {
    const total = heightFt * 12 + hIn;
    if (!Number.isFinite(heightFt) || heightFt < 4 || heightFt > 7 || hIn < 0 || hIn >= 12 || total < 48 || total > 90)
      errors.heightFt = "Please enter your height in feet and inches.";
  }

  const weightLb = num(raw.weightLb);
  if (check("weightLb") && (!Number.isFinite(weightLb) || weightLb < 80 || weightLb > 700))
    errors.weightLb = "Please enter your weight in pounds.";

  const activity = str(raw.activity) as Activity;
  if (check("activity") && !ACTIVITY_LEVELS.some((a) => a.value === activity)) errors.activity = "Please choose one.";

  const goal = str(raw.goal) as Goal;
  if (check("goal") && !GOALS.some((g) => g.value === goal)) errors.goal = "Please choose one.";

  let pace = str(raw.pace) as Pace | "";
  if (goal !== "lose") pace = "";
  else if (check("pace") && !PACES.some((p) => p.value === pace)) errors.pace = "Please choose one.";

  const tryingFor = str(raw.tryingFor) as TryingFor;
  if (check("tryingFor") && !TRYING_FOR.some((t) => t.value === tryingFor)) errors.tryingFor = "Please choose one.";

  // Recomp has no goal-weight question: they pick a body type and the goal weight is worked out from it.
  const isRecomp = goal === "recomp";
  const bodyFatPct = isRecomp ? Math.round(num(raw.bodyFatPct)) : 0;
  const comp = isRecomp ? bodyComp(sex, weightLb, bodyFatPct) : null;
  if (check("bodyFatPct") && isRecomp && !(BODY_TYPES[sex as keyof typeof BODY_TYPES] ?? []).some((b) => b.pct === bodyFatPct))
    errors.bodyFatPct = "Please pick the one that looks most like you.";
  const goalWeightLb = isRecomp ? (comp?.goalWeightLb ?? weightLb) : num(raw.goalWeightLb);
  if (check("goalWeightLb") && !isRecomp) {
    if (!Number.isFinite(goalWeightLb) || goalWeightLb < 80 || goalWeightLb > 700)
      errors.goalWeightLb = "Please enter your goal weight in pounds.";
    else if (Number.isFinite(weightLb) && goal === "lose" && goalWeightLb >= weightLb)
      errors.goalWeightLb = "For fat loss, your goal weight should be below your current weight.";
    else if (Number.isFinite(weightLb) && goal === "muscle" && goalWeightLb <= weightLb)
      errors.goalWeightLb = "To build muscle, your goal weight should be above your current weight.";
  }

  const allowed = obstaclesFor(goal).map((o) => o.value as string);
  const obstacles = (Array.isArray(raw.obstacles) ? [...new Set(raw.obstacles.map(str))] : []).filter((o) =>
    allowed.includes(o),
  ) as Obstacle[];
  if (check("obstacles") && obstacles.length === 0) errors.obstacles = "Pick at least one.";

  // Food preferences are optional: unknown values are dropped, typed notes are trimmed.
  const likes = (Array.isArray(raw.likes) ? [...new Set(raw.likes.map(str))] : []).filter((f) => ALL_FOODS.includes(f));
  const avoid = (Array.isArray(raw.avoid) ? [...new Set(raw.avoid.map(str))] : []).filter((f) =>
    (AVOID_OPTIONS as readonly string[]).includes(f),
  );
  const likesOther = cleanFoodText(raw.likesOther);
  const avoidOther = cleanFoodText(raw.avoidOther);

  const name = str(raw.name);
  if (check("name") && (name.length < 2 || name.length > 120)) errors.name = "Please enter your name.";

  const email = str(raw.email).toLowerCase();
  if (check("email") && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254))
    errors.email = "Please enter a valid email address.";

  const source = str(raw.source).slice(0, 60) || "Nutrition Plan Calculator";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      sex,
      age,
      heightFt,
      heightIn: hIn,
      weightLb: Math.round(weightLb * 10) / 10,
      goalWeightLb: Math.round(goalWeightLb * 10) / 10,
      bodyFatPct,
      activity,
      goal,
      pace,
      tryingFor,
      obstacles,
      likes,
      likesOther,
      avoid,
      avoidOther,
      name,
      email,
      source,
    },
  };
}

/** Maps an exact age onto the application's age-range buttons. */
export function ageRangeFor(age: number): string {
  if (age >= 55) return "55+";
  if (age >= 45) return "45-54";
  if (age >= 35) return "35-44";
  if (age >= 25) return "25-34";
  if (age >= 18) return "Under 25";
  return "";
}

export function labelOf<T extends { value: string; label: string }>(list: readonly T[], v: string): string {
  return list.find((x) => x.value === v)?.label ?? v;
}

/** A meal's name for the chosen goal (some meals change for building muscle). */
export function mealName(m: { name: string; nameFor?: Partial<Record<string, string>> }, goal: string): string {
  return m.nameFor?.[goal] ?? m.name;
}

/** The first obstacle they picked, for the follow-up email that addresses it. */
export function primaryObstacle(obstacles: Obstacle[]): { phrase: string; tip: string } | null {
  const o = OBSTACLES.find((x) => obstacles.includes(x.value));
  return o ? { phrase: o.phrase, tip: fillFoods(o.tip) } : null;
}
