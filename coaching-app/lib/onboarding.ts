/**
 * The onboarding steps, in order. Stored on the client row as `onboarding_step`.
 * Since Dec 7, 2026 there are three (the client's start page shows them as the "Today" checklist):
 * the welcome, install and how-it-works screens became part of the start page itself.
 */
export const ONBOARDING_STEPS = [
  { id: "agreement", label: "Sign your coaching agreement", path: "/onboarding/agreement" },
  { id: "questions", label: "Fill in your onboarding form", path: "/onboarding/questions" },
  { id: "kickoff", label: "Book your kickoff call", path: "/onboarding/kickoff" },
] as const;

export type StepId = (typeof ONBOARDING_STEPS)[number]["id"] | "done";

/** Steps that no longer exist, and the step a client saved on one of them is really at. */
const LEGACY: Record<string, StepId> = { welcome: "agreement", install: "agreement", how_it_works: "kickoff" };

export function isStepId(v: string): v is StepId {
  return v === "done" || ONBOARDING_STEPS.some((s) => s.id === v);
}

/** Position of a step (done = after the last step). Unknown values count as the first step. */
export function stepIndex(step: string): number {
  if (step === "done") return ONBOARDING_STEPS.length;
  const id = LEGACY[step] ?? step;
  const i = ONBOARDING_STEPS.findIndex((s) => s.id === id);
  return i < 0 ? 0 : i;
}

export function nextStep(step: string): StepId {
  const i = stepIndex(step);
  return i + 1 >= ONBOARDING_STEPS.length ? "done" : ONBOARDING_STEPS[i + 1].id;
}

/** Where the client should be sent to continue onboarding. */
export function stepPath(step: string): string {
  if (step === "done") return "/";
  return ONBOARDING_STEPS[stepIndex(step)].path;
}

/** The step's label, also for a legacy value. */
export function stepLabel(step: string): string | null {
  return step === "done" ? null : ONBOARDING_STEPS[stepIndex(step)].label;
}

/** Status of each step for a checklist. */
export function checklist(current: string): { id: string; label: string; path: string; state: "done" | "current" | "locked" }[] {
  const at = stepIndex(current);
  return ONBOARDING_STEPS.map((s, i) => ({
    id: s.id,
    label: s.label,
    path: s.path,
    state: i < at ? "done" : i === at ? "current" : "locked",
  }));
}
