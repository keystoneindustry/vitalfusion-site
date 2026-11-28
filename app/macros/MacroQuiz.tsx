"use client";

import { readAttribution } from "@/app/components/Attribution";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Rich from "../components/Rich";
import SampleDayCard from "./SampleDayCard";
import { AVOID_OPTIONS, FOOD_GROUPS } from "@/lib/foods";
import type { SampleDay } from "@/lib/sample-day";
import { site } from "@/content/site";
import {
  ACTIVITY_LEVELS,
  BODY_TYPES,
  bodyComp,
  GOALS,
  RULES,
  obstaclesFor,
  PACES,
  SEXES,
  TRYING_FOR,
  ageRangeFor,
  calculate,
  formatDate,
  goalDate,
  labelOf,
  REALITY_PUNCH,
  realityContext,
  tipsFor,
  validateQuiz,
  type MacroResults,
  type QuizErrors,
  type QuizInput,
} from "@/lib/macros";

// Hidden nutrition plan calculator (vitalfusioncoaching.com/macros). One question per
// screen; single-choice questions advance on tap. Name + email come last.

type Answers = {
  sex: string;
  age: string;
  heightFt: string;
  heightIn: string;
  weightLb: string;
  goalWeightLb: string;
  bodyFatPct: string;
  activity: string;
  goal: string;
  pace: string;
  tryingFor: string;
  obstacles: string[];
  likes: string[];
  likesOther: string;
  avoid: string[];
  avoidOther: string;
  name: string;
  email: string;
};

const EMPTY: Answers = {
  sex: "", age: "", heightFt: "", heightIn: "", weightLb: "", goalWeightLb: "", bodyFatPct: "",
  activity: "", goal: "", pace: "", tryingFor: "", obstacles: [],
  likes: [], likesOther: "", avoid: [], avoidOther: "",
  name: "", email: "",
};

type StepId = "sex" | "age" | "height" | "weight" | "goalWeight" | "bodyType" | "activity" | "goal" | "pace" | "trying" | "obstacles" | "likes" | "avoid" | "lead";

const FIELDS: Record<StepId, (keyof QuizInput)[]> = {
  sex: ["sex"],
  age: ["age"],
  height: ["heightFt"],
  weight: ["weightLb"],
  goalWeight: ["goalWeightLb"],
  bodyType: ["bodyFatPct"],
  activity: ["activity"],
  goal: ["goal"],
  pace: ["pace"],
  trying: ["tryingFor"],
  obstacles: ["obstacles"],
  likes: ["likes"],
  avoid: ["avoid"],
  lead: ["name", "email"],
};

const APPLY_SAVE_KEY = "vf-apply-progress"; // read by the application form

// Goal comes first; the rest of the path depends on it.
function stepsFor(goal: string): StepId[] {
  const s: StepId[] = ["goal"];
  if (goal === "lose") s.push("pace"); // speed question is only for fat loss
  s.push("sex", "age", "height", "weight");
  // Recomp picks a body type instead of typing a goal weight.
  s.push(goal === "recomp" ? "bodyType" : "goalWeight");
  s.push("activity", "trying", "obstacles", "likes", "avoid", "lead");
  return s;
}

const GOAL_WEIGHT_Q: Record<string, { q: string; hint: string; placeholder: string }> = {
  lose: { q: "What's your goal weight?", hint: "Your best guess is fine. I'll show you when you could hit it.", placeholder: "e.g. 170" },
  muscle: { q: "What weight do you want to build up to?", hint: "Your best guess is fine. I'll show you when you could hit it.", placeholder: "e.g. 190" },
};

const TRYING_Q: Record<string, string> = {
  lose: "How long have you been trying to lose the weight?",
  muscle: "How long have you been trying to build muscle?",
  recomp: "How long have you been trying to lose fat and build muscle?",
};

function newRequestId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Resolves once the page is on screen (phones pause requests while the page is in the background). */
function whenVisible(): Promise<void> {
  if (typeof document === "undefined" || document.visibilityState === "visible") return Promise.resolve();
  return new Promise((ok) => {
    const on = () => {
      if (document.visibilityState === "visible") {
        document.removeEventListener("visibilitychange", on);
        ok();
      }
    };
    document.addEventListener("visibilitychange", on);
  });
}

export default function MacroQuiz({ source }: { source: string }) {
  const q = site.macroQuiz;
  const [started, setStarted] = useState(false);
  const [a, setA] = useState<Answers>(EMPTY);
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState<QuizErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [emailFailed, setEmailFailed] = useState(false);
  const [result, setResult] = useState<{ input: QuizInput; r: MacroResults } | null>(null);
  const [day, setDay] = useState<SampleDay | "loading" | "fallback">("loading");
  const [company, setCompany] = useState(""); // honeypot
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const steps = stepsFor(a.goal);
  const stepId = steps[Math.min(idx, steps.length - 1)];
  const isLast = stepId === "lead";

  const payload = (ans: Answers = a) => ({ ...ans, source });

  function scrollTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function set<K extends keyof Answers>(k: K, v: Answers[K]) {
    setA((p) => ({ ...p, [k]: v }));
    setErrors({});
  }

  function stepErrors(ans: Answers, id: StepId): QuizErrors {
    const res = validateQuiz(payload(ans), FIELDS[id]);
    return res.ok ? {} : res.errors;
  }

  function goTo(n: number) {
    setErrors({});
    setIdx(n);
    scrollTop();
  }

  function next() {
    const errs = stepErrors(a, stepId);
    if (Object.keys(errs).length) return setErrors(errs);
    goTo(idx + 1);
  }

  function pick<K extends "sex" | "activity" | "goal" | "pace" | "tryingFor">(k: K, v: string) {
    const updated = { ...a, [k]: v };
    if (k === "goal") {
      if (v !== "lose") updated.pace = "";
      const ok = obstaclesFor(v).map((o) => o.value as string);
      updated.obstacles = updated.obstacles.filter((o) => ok.includes(o));
    }
    // The body-type pictures differ for men and women, so a new sex clears the old pick.
    if (k === "sex" && v !== a.sex) updated.bodyFatPct = "";
    setA(updated);
    setErrors({});
    if (timer.current) clearTimeout(timer.current);
    // Steps can change when the goal changes (pace only for fat loss).
    const nextSteps = stepsFor(updated.goal);
    const here = nextSteps.indexOf(stepId);
    timer.current = setTimeout(() => goTo(here + 1), 260);
  }

  function pickBody(pct: number) {
    setA((p) => ({ ...p, bodyFatPct: String(pct) }));
    setErrors({});
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => goTo(idx + 1), 260);
  }

  function toggleIn(k: "likes" | "avoid", v: string) {
    set(k, a[k].includes(v) ? a[k].filter((x) => x !== v) : [...a[k], v]);
  }

  function toggleObstacle(v: string) {
    set("obstacles", a.obstacles.includes(v) ? a.obstacles.filter((x) => x !== v) : [...a.obstacles, v]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isLast) return next();
    const res = validateQuiz(payload());
    if (!res.ok) {
      const bad = steps.findIndex((id) => FIELDS[id].some((f) => res.errors[f]));
      setIdx(Math.max(0, bad));
      setErrors(res.errors);
      return;
    }
    const input = res.data;
    const r = calculate(input);
    setStatus("sending");
    // Ask for the AI sample day straight away (it takes ~10-20 s and also sends the results email).
    // Phones can drop a long request (screen locks, app switch), so retry a couple of times with the
    // same requestId: the server hands back the same day and never sends the email twice.
    setDay("loading");
    const mealsBody = JSON.stringify({ ...payload(), company, requestId: newRequestId() });
    (async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (attempt > 0) {
          await whenVisible();
          await new Promise((ok) => setTimeout(ok, 1500));
        }
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 75000);
          const x = await fetch("/api/macros/meals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: mealsBody,
            signal: ctrl.signal,
          });
          clearTimeout(timer);
          if (!x.ok && x.status >= 500) continue;
          const json: { day?: SampleDay | null; emailed?: boolean } = await x.json();
          setDay(json.day ?? "fallback");
          if (json.emailed === false) setEmailFailed(true);
          return;
        } catch {
          // network drop or timeout: try again
        }
      }
      setDay("fallback");
    })();
    try {
      const resp = await fetch("/api/macros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload(), company, mealsPending: true, attr: readAttribution() }),
      });
      if (resp.status === 422) {
        const json = await resp.json().catch(() => ({}));
        setErrors(json.errors ?? {});
        setStatus("idle");
        return;
      }
      const json = await resp.json().catch(() => ({}));
      setEmailFailed(!resp.ok || json.emailed === false);
    } catch {
      setEmailFailed(true);
    }
    // Results always show, even if the email couldn't be sent.
    setResult({ input, r });
    setStatus("done");
    window.scrollTo({ top: 0 });
  }

  function prefillApplication(input: QuizInput) {
    // Pre-fills the application (lib/application.ts) with what the calculator already knows.
    const obstacles = new Set<string>(["nutrition"]);
    if (input.obstacles.some((o) => o === "busy" || o === "gym")) obstacles.add("time");
    if (input.obstacles.includes("consistency")) obstacles.add("consistency");
    if (input.obstacles.includes("program")) obstacles.add("training");
    const goal = input.goal === "lose" ? "lose_fat" : input.goal === "muscle" ? "build_muscle" : "recomp";
    try {
      sessionStorage.setItem(
        APPLY_SAVE_KEY,
        JSON.stringify({
          a: { fullName: input.name, email: input.email, ageRange: ageRangeFor(input.age), goal, obstacles: [...obstacles] },
          step: 0,
        }),
      );
    } catch {}
  }

  const err = (k: keyof QuizErrors) => (errors[k] ? <p className="err" role="alert">{errors[k]}</p> : null);

  /* ───────── Results ───────── */
  if (status === "done" && result) {
    const { input, r } = result;
    const first = input.name.split(/\s+/)[0];
    const paceLabel = labelOf(PACES, input.pace);
    const weekly = Math.abs(r.weeklyChangeLb);
    const tips = tipsFor(input.obstacles, input.avoid);
    const date = r.weeksToGoal ? formatDate(goalDate(r.weeksToGoal)) : null;
    const months = r.weeksToGoal ? Math.round(r.weeksToGoal / 4.345) : 0;
    const goalLine =
      input.goal === "lose"
        ? r.minorAtMaintenance
          ? "Maintenance calories + high protein"
          : `${paceLabel} fat loss · about ${weekly.toFixed(1)} lb a week`
        : input.goal === "muscle"
          ? `Build muscle · ${RULES.muscleSurplus} calories above maintenance`
          : r.minorAtMaintenance
            ? "Maintenance calories + high protein"
            : `Recomp · ${RULES.recompDeficit} calories below maintenance`;
    const comp = input.goal === "recomp" ? bodyComp(input.sex, input.weightLb, input.bodyFatPct) : null;
    const total = r.protein * 4 + r.carbs * 4 + r.fat * 9;
    const pct = (g: number, cal: number) => Math.round(((g * cal) / total) * 100);

    return (
      <main className="wrap macros lp apply-lp macros-lp macros-results" ref={topRef}>
        <p className="kicker">Your plan is ready</p>
        <h1 className="title">{first}, here are your <em>numbers</em></h1>

        <section className="m-cal">
          <p className="m-cal-label">Eat about</p>
          <p className="m-cal-num">{r.calories.toLocaleString()}</p>
          <p className="m-cal-unit">calories a day</p>
          <p className="m-cal-goal">{goalLine}</p>
        </section>

        <div className="m-macros">
          <div className="m-macro"><span className="m-g">{r.protein}g</span><span className="m-name">Protein</span></div>
          <div className="m-macro"><span className="m-g">{r.carbs}g</span><span className="m-name">Carbs</span></div>
          <div className="m-macro"><span className="m-g">{r.fat}g</span><span className="m-name">Fat</span></div>
        </div>
        <div className="m-bar" aria-hidden>
          <span className="m-bar-p" style={{ width: `${pct(r.protein, 4)}%` }} />
          <span className="m-bar-c" style={{ width: `${pct(r.carbs, 4)}%` }} />
          <span className="m-bar-f" style={{ width: `${pct(r.fat, 9)}%` }} />
        </div>
        <p className="m-fine">
          Plus <strong>{r.fiber}g+ of fiber</strong> a day. Your maintenance is about {r.maintenance.toLocaleString()} calories.
        </p>

        {r.minorAtMaintenance && (
          <p className="m-note">Because you&apos;re under 18, I&apos;ve kept you at maintenance calories. Your body is still growing, so focus on protein, training and healthy habits instead of dieting.</p>
        )}
        {r.teenGentle && (
          <p className="m-note">Because you&apos;re under 18, don&apos;t eat less than this. Your body is still growing, so focus on protein, training and healthy habits, not just the scale.</p>
        )}
        {r.floorApplied && (
          <p className="m-note">Your target is set at a safe minimum, so progress will be gradual. Adding daily walks or workouts is the best way to speed it up.</p>
        )}

        {comp && (
          <section className="m-section m-comp">
            <h2 className="m-h2">Where you are right now</h2>
            <div className="m-comp-grid">
              <div className="m-comp-stat"><b>~{comp.bodyFatPct}%</b><span>Body fat</span></div>
              <div className="m-comp-stat"><b>{comp.leanLb} lb</b><span>Lean mass</span></div>
              <div className="m-comp-stat"><b>{comp.fatLb} lb</b><span>Body fat</span></div>
            </div>
            <div className="m-comp-target">
              <p className="m-comp-label">Your first target</p>
              <p className="m-comp-big">About {comp.goalWeightLb} lbs at {comp.targetPct}% body fat</p>
              <p className="m-fine">
                {comp.fatToLoseLb > 0 ? `That's about ${comp.fatToLoseLb} lb of fat gone while you keep, or add to, the muscle you have. ` : ""}
                The scale moves slowly on a recomp. Your waist, the mirror and your lifts change first.
              </p>
            </div>
            <p className="m-fine">Estimated from the body type you picked, so treat it as a ballpark.</p>
          </section>
        )}

        {date && (
          <section className="m-date">
            <p className="m-date-label">At this pace, you could reach</p>
            <p className="m-date-big">{comp ? "About " : ""}{input.goalWeightLb} lbs by {date}</p>
            <p className="m-fine">
              That&apos;s about {r.weeksToGoal} weeks{months >= 3 ? ` (around ${months} months)` : ""}. It&apos;s an estimate: progress is never a straight line, but consistency gets you there.
            </p>
          </section>
        )}

        {tips.length > 0 && (
          <section className="m-section">
            <h2 className="m-h2">Based on what gets in your way</h2>
            <div className="m-tips">
              {tips.map((t) => (
                <div key={t.label} className="m-tip">
                  <p className="m-tip-label">{t.label}</p>
                  <p>{t.tip}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <SampleDayCard day={day} input={input} r={r} />

        <section className="m-bridge">
          <div className="m-reality">
            {realityContext(input) && <p className="m-reality-context">{realityContext(input)}</p>}
            <p className="m-reality-punch">{REALITY_PUNCH}</p>
          </div>
          <h2 className="m-h2">{q.bridgeTitle}</h2>
          <p>{q.bridge}</p>
          <figure className="m-client">
            <p className="m-client-label">{q.clientExample.label}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={q.clientExample.image} alt={`Weigh-in chart: ${q.clientExample.headline}`} loading="lazy" />
            <figcaption>
              <strong>{q.clientExample.headline}</strong>
              <span>{q.clientExample.text}</span>
            </figcaption>
          </figure>
          <Link href="/?source=macro-quiz" className="btn-cta" onClick={() => prefillApplication(input)}>
            {q.bridgeButton}
          </Link>
          <p className="m-vary">{q.resultsVary}</p>
        </section>

        <p className="m-emailed">
          {emailFailed
            ? "We couldn't email your results right now. Screenshot this page so you have them."
            : `📩 I also emailed a copy to ${input.email}.`}
        </p>
        <p className="m-disclaimer">{q.disclaimer}</p>
      </main>
    );
  }

  /* ───────── Intro (same look as the Blueprint sign-up page: .bp styles in globals.css) ───────── */
  if (!started) {
    const start = () => { setStarted(true); window.scrollTo(0, 0); };
    return (
      <main className="wrap macros lp apply-lp macros-lp bp">
        <div className="bp-grid" aria-hidden />
        <header className="bp-hero">
          <p className="bp-pill"><span aria-hidden />{q.pill}</p>
          <h1 className="bp-title">Nutrition Plan <em>Calculator</em></h1>
          <p className="lead">{q.intro}</p>
          <button type="button" className="btn-cta bp-top-cta" onClick={start}>{q.startButton}</button>
        </header>

        <div className="bp-preview" aria-hidden>
          <p className="bp-preview-title">Your daily targets</p>
          <div className="bp-preview-cal"><span className="mp-blur">2,150</span><small>calories</small></div>
          <div className="bp-preview-macros">
            {["Protein", "Carbs", "Fat"].map((m, i) => (
              <div key={m}><span className="mp-blur">{["170 g", "215 g", "68 g"][i]}</span><small>{m}</small></div>
            ))}
          </div>
          <p className="bp-preview-note">Your numbers show up here</p>
        </div>

        <div className="bp-stats">
          {q.stats.map((st) => (
            <div key={st.label} className="bp-stat"><b>{st.value}</b><span>{st.label}</span></div>
          ))}
        </div>

        <h2 className="bp-h2">What you <em>get</em></h2>
        <ol className="bp-list">
          {q.gets.map((g, i) => (
            <li key={g.name} className="bp-item">
              <span className="bp-num" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              <div className="bp-item-body bp-item-plain">
                <p className="bp-item-name">{g.name}</p>
                <p className="bp-item-text">{g.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="bp-coach">
          <img src="/images/email/tyler-work.jpg" alt="Tyler" width={520} height={682} loading="lazy" />
          <div>
            <p className="bp-coach-quote">{q.coachQuote}</p>
            <p className="bp-coach-name">Tyler · {site.brand}</p>
          </div>
        </div>

        <button type="button" className="btn-cta bp-bottom-cta" onClick={start}>{q.startButton}</button>
        <p className="hero-note bp-center">{q.note}</p>
      </main>
    );
  }

  /* ───────── Quiz ───────── */
  const pctDone = Math.round(((idx + 1) / steps.length) * 100);
  const choice = (k: "sex" | "activity" | "goal" | "pace" | "tryingFor", list: readonly { value: string; label: string; detail?: string; badge?: string; gold?: boolean }[]) => (
    <div className="choices">
      {list.map((o) => (
        <button
          type="button"
          key={o.value}
          className={`choice ${o.detail ? "long" : ""} ${o.gold ? "gold" : ""} ${a[k] === o.value ? "on" : ""}`}
          aria-pressed={a[k] === o.value}
          onClick={() => pick(k, o.value)}
        >
          <span className="choice-text">
            <span className="choice-title">
              {o.label}
              {o.badge && <span className="badge">{o.badge}</span>}
            </span>
            {o.detail && <span className="choice-detail">{o.detail}</span>}
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="wrap apply macros lp apply-lp macros-lp">
      <div ref={topRef} />
      <header className="apply-head">
        <p className="kicker">{site.brand}</p>
        <h1 className="apply-title"><Rich text={q.title} /></h1>
      </header>

      <div className="apply-card card-lp">
      <div className="progress" aria-hidden>
        <div className="progress-bar" style={{ width: `${pctDone}%` }} />
      </div>
      <div className="progress-row">
        {idx > 0 ? (
          <button type="button" className="back" onClick={() => goTo(idx - 1)}>← Back</button>
        ) : (
          <span />
        )}
        <span className="progress-label">Question {idx + 1} of {steps.length}</span>
      </div>

      <form onSubmit={submit} noValidate className="step-form">
        <div className="step" key={stepId}>
          {stepId === "sex" && (
            <fieldset>
              <legend className="q">What&apos;s your sex?</legend>
              <p className="hint">Used for the calorie formula.</p>
              {choice("sex", SEXES)}
              {err("sex")}
            </fieldset>
          )}

          {stepId === "age" && (
            <div>
              <label htmlFor="age" className="q">How old are you?</label>
              <input id="age" inputMode="numeric" pattern="[0-9]*" autoFocus placeholder="e.g. 30" value={a.age} onChange={(e) => set("age", e.target.value.replace(/\D/g, "").slice(0, 3))} />
              {err("age")}
            </div>
          )}

          {stepId === "height" && (
            <div>
              <p className="q">How tall are you?</p>
              <div className="pair">
                <div className="unit-input">
                  <input id="heightFt" aria-label="Feet" inputMode="numeric" pattern="[0-9]*" autoFocus placeholder="5" value={a.heightFt} onChange={(e) => set("heightFt", e.target.value.replace(/\D/g, "").slice(0, 1))} />
                  <span>ft</span>
                </div>
                <div className="unit-input">
                  <input id="heightIn" aria-label="Inches" inputMode="decimal" placeholder="10" value={a.heightIn} onChange={(e) => set("heightIn", e.target.value.replace(/[^\d.]/g, "").slice(0, 4))} />
                  <span>in</span>
                </div>
              </div>
              {err("heightFt")}
            </div>
          )}

          {stepId === "weight" && (
            <div>
              <label htmlFor="weightLb" className="q">What do you weigh right now?</label>
              <div className="unit-input">
                <input id="weightLb" inputMode="decimal" autoFocus placeholder="e.g. 185" value={a.weightLb} onChange={(e) => set("weightLb", e.target.value.replace(/[^\d.]/g, "").slice(0, 5))} />
                <span>lbs</span>
              </div>
              {err("weightLb")}
            </div>
          )}

          {stepId === "goalWeight" && (
            <div>
              <label htmlFor="goalWeightLb" className="q">{(GOAL_WEIGHT_Q[a.goal] ?? GOAL_WEIGHT_Q.lose).q}</label>
              <p className="hint">{(GOAL_WEIGHT_Q[a.goal] ?? GOAL_WEIGHT_Q.lose).hint}</p>
              <div className="unit-input">
                <input id="goalWeightLb" inputMode="decimal" autoFocus placeholder={(GOAL_WEIGHT_Q[a.goal] ?? GOAL_WEIGHT_Q.lose).placeholder} value={a.goalWeightLb} onChange={(e) => set("goalWeightLb", e.target.value.replace(/[^\d.]/g, "").slice(0, 5))} />
                <span>lbs</span>
              </div>
              {err("goalWeightLb")}
            </div>
          )}

          {stepId === "bodyType" && (
            <fieldset>
              <legend className="q">Which one looks most like you right now?</legend>
              <p className="hint">Tap the closest match. I&apos;ll use it to estimate your body fat and set your first target.</p>
              <div className="body-grid">
                {(BODY_TYPES[a.sex === "female" ? "female" : "male"]).map((b) => {
                  const on = a.bodyFatPct === String(b.pct);
                  return (
                    <button type="button" key={b.pct} className={`body-card ${on ? "on" : ""}`} aria-pressed={on} aria-label={`About ${b.pct}% body fat: ${b.label}`} onClick={() => pickBody(b.pct)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="body-fig" src={`/images/bodytypes/${a.sex === "female" ? "f" : "m"}${b.pct}.webp`} alt="" width={360} height={480} />
                      <span className="body-pct">{b.pct}%</span>
                      <span className="body-label">{b.label}</span>
                    </button>
                  );
                })}
              </div>
              {err("bodyFatPct")}
            </fieldset>
          )}

          {stepId === "activity" && (
            <fieldset>
              <legend className="q">How active are you?</legend>
              {choice("activity", ACTIVITY_LEVELS)}
              {err("activity")}
            </fieldset>
          )}

          {stepId === "goal" && (
            <fieldset>
              <legend className="q">What&apos;s your main goal?</legend>
              {choice("goal", GOALS)}
              {err("goal")}
            </fieldset>
          )}

          {stepId === "pace" && (
            <fieldset>
              <legend className="q">How fast do you want to lose it?</legend>
              {choice("pace", PACES)}
              {err("pace")}
            </fieldset>
          )}

          {stepId === "trying" && (
            <fieldset>
              <legend className="q">{TRYING_Q[a.goal] ?? TRYING_Q.lose}</legend>
              {choice("tryingFor", TRYING_FOR)}
              {err("tryingFor")}
            </fieldset>
          )}

          {stepId === "obstacles" && (
            <fieldset>
              <legend className="q">What usually gets in the way?</legend>
              <p className="hint">Select all that apply</p>
              <div className="choices">
                {obstaclesFor(a.goal).map((o) => {
                  const on = a.obstacles.includes(o.value);
                  return (
                    <button type="button" key={o.value} className={`choice multi ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggleObstacle(o.value)}>
                      <span className="tick" aria-hidden>{on ? "✓" : ""}</span>
                      {o.label}
                    </button>
                  );
                })}
              </div>
              {err("obstacles")}
            </fieldset>
          )}

          {stepId === "likes" && (
            <fieldset>
              <legend className="q">Which foods do you love?</legend>
              <p className="hint">Tap all you like. I&apos;ll build your sample day around them.</p>
              {FOOD_GROUPS.map((g) => (
                <div key={g.label} className="food-group">
                  <p className="food-group-label">{g.label}</p>
                  <div className="food-chips">
                    {g.foods.map((f) => {
                      const on = a.likes.includes(f);
                      return (
                        <button type="button" key={f} className={`food-chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggleIn("likes", f)}>
                          {on && <span aria-hidden>✓ </span>}
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="field food-other">
                <label htmlFor="likesOther">Anything else you love? <span className="muted">(Optional)</span></label>
                <input id="likesOther" maxLength={200} value={a.likesOther} onChange={(e) => set("likesOther", e.target.value)} placeholder="e.g. sushi, burrito bowls, pancakes" />
              </div>
            </fieldset>
          )}

          {stepId === "avoid" && (
            <fieldset>
              <legend className="q">Anything you don&apos;t eat?</legend>
              <p className="hint">Tap any that apply, or skip if you eat everything.</p>
              <div className="food-chips">
                {AVOID_OPTIONS.map((f) => {
                  const on = a.avoid.includes(f);
                  return (
                    <button type="button" key={f} className={`food-chip avoid ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggleIn("avoid", f)}>
                      {on && <span aria-hidden>✕ </span>}
                      {f}
                    </button>
                  );
                })}
              </div>
              <div className="field food-other">
                <label htmlFor="avoidOther">Allergies or other foods you don&apos;t like? <span className="muted">(Optional)</span></label>
                <input id="avoidOther" maxLength={200} value={a.avoidOther} onChange={(e) => set("avoidOther", e.target.value)} placeholder="e.g. mushrooms, shellfish allergy" />
              </div>
            </fieldset>
          )}

          {stepId === "lead" && (
            <div>
              <p className="q">{q.leadTitle}</p>
              <p className="hint">{q.leadNote}</p>
              <div className="field">
                <label htmlFor="name">First & last name</label>
                <input id="name" autoComplete="name" value={a.name} onChange={(e) => set("name", e.target.value)} placeholder="John Doe" />
                {err("name")}
              </div>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" inputMode="email" value={a.email} onChange={(e) => set("email", e.target.value)} placeholder="john@example.com" />
                {err("email")}
              </div>
              <div className="hp" aria-hidden>
                <label htmlFor="company">Company</label>
                <input id="company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        {["age", "height", "weight", "goalWeight", "obstacles", "likes", "avoid", "lead"].includes(stepId) && (
          <button type="submit" className="btn-cta submit" disabled={status === "sending"}>
            {isLast
              ? status === "sending" ? "Calculating…" : q.resultsButton
              : (stepId === "likes" && a.likes.length === 0 && !a.likesOther.trim()) || (stepId === "avoid" && a.avoid.length === 0 && !a.avoidOther.trim())
                ? "Skip →"
                : "Continue →"}
          </button>
        )}
        {isLast && <p className="privacy">No spam. Your info stays private.</p>}
      </form>
      </div>
    </main>
  );
}
