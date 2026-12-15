"use client";
/* eslint-disable @next/next/no-img-element */

import { readAttribution } from "@/app/components/Attribution";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { site } from "@/content/site";
import { BODY_TYPES } from "@/lib/macros";
import {
  AUDIT,
  AUDIT_GOALS,
  AUDIT_STEPS,
  BEYOND_AUDIT,
  CONTEXT,
  CONTEXT_IDS,
  QUESTION_COUNT,
  QUESTIONS,
  applicationPrefill,
  band,
  scoreAudit,
  validateAudit,
  type AuditErrors,
  type AuditInput,
  type AuditResult,
  type AuditStep,
  type ContextId,
  type ScoredId,
} from "@/lib/audit";

// The Physique Audit (vitalfusioncoaching.com/audit). Intro → one question per screen (taps move on by
// themselves) → name + email → a short "scoring" screen → results. Questions, scoring and all results
// wording live in lib/audit.ts. The results are worked out here in the browser, so they always show;
// /api/audit sends the email, starts the follow-ups and saves the lead in the background.

type Answers = { goal: string; bodyFatPct: string; weightLb: string; name: string; email: string } & Record<ScoredId | ContextId, string>;

const EMPTY = {
  goal: "", bodyFatPct: "", weightLb: "", name: "", email: "",
  ...Object.fromEntries([...QUESTIONS.map((q) => q.id), ...CONTEXT_IDS].map((id) => [id, ""])),
} as Answers;

const APPLY_SAVE_KEY = "vf-apply-progress"; // read by the application form
const SCORING_LINES = ["Scoring your training", "Checking your nutrition", "Looking at recovery and consistency", "Finding your bottleneck"];

const fmt = (n: number) => (n % 1 ? n.toFixed(1) : String(n));

export default function PhysiqueAudit({ source }: { source: string }) {
  const [started, setStarted] = useState(false);
  const [a, setA] = useState<Answers>(EMPTY);
  const [idx, setIdx] = useState(0);
  const [errors, setErrors] = useState<AuditErrors>({});
  const [company, setCompany] = useState(""); // honeypot
  const [phase, setPhase] = useState<"quiz" | "scoring" | "done">("quiz");
  const [result, setResult] = useState<{ input: AuditInput; r: AuditResult } | null>(null);
  const [emailFailed, setEmailFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const stepId: AuditStep = AUDIT_STEPS[Math.min(idx, AUDIT_STEPS.length - 1)];
  const isLast = stepId === "contact";
  const question = QUESTIONS.find((q) => q.id === stepId);
  const contextId = CONTEXT_IDS.find((id) => id === stepId);

  const payload = (ans: Answers = a) => {
    const { goal, bodyFatPct, weightLb, name, email, tryingFor, experience, derail, ...answers } = ans;
    return { goal, bodyFatPct, weightLb, name, email, answers, context: { tryingFor, experience, derail }, source };
  };

  function goTo(n: number) {
    setErrors({});
    setIdx(n);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function set<K extends keyof Answers>(k: K, v: string) {
    setA((p) => ({ ...p, [k]: v }));
    setErrors({});
  }

  /** Tap an answer: save it and move on after a beat, so they see it light up. */
  function pick(k: keyof Answers, v: string) {
    setA((p) => ({ ...p, [k]: v }));
    setErrors({});
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => goTo(idx + 1), 260);
  }

  function start() {
    setStarted(true);
    window.scrollTo({ top: 0 });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isLast) {
      const res = validateAudit(payload(), [stepId]);
      if (!res.ok) return setErrors(res.errors);
      return goTo(idx + 1);
    }
    const res = validateAudit(payload());
    if (!res.ok) {
      const bad = AUDIT_STEPS.findIndex((id) => res.errors[id]);
      if (bad >= 0) setIdx(bad);
      setErrors(res.errors);
      return;
    }
    const input = res.data;
    setResult({ input, r: scoreAudit(input) });
    setPhase("scoring");
    window.scrollTo({ top: 0 });
    setTimeout(() => {
      setPhase("done");
      window.scrollTo({ top: 0 });
    }, 2600);
    try {
      const resp = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload(), company, attr: readAttribution() }),
        keepalive: true,
      });
      const json = await resp.json().catch(() => ({}));
      setEmailFailed(!resp.ok || json.emailed === false);
    } catch {
      setEmailFailed(true);
    }
  }

  function prefillApplication() {
    if (!result) return;
    try {
      sessionStorage.setItem(APPLY_SAVE_KEY, JSON.stringify({ a: applicationPrefill(result.input, result.r), step: 0 }));
    } catch {}
  }

  const err = (k: keyof AuditErrors) => (errors[k] ? <p className="err" role="alert">{errors[k]}</p> : null);

  /* ───────── Scoring (short pause before the results) ───────── */
  if (phase === "scoring") {
    return (
      <main className="wrap macros lp apply-lp macros-lp pa pa-scoring">
        <div className="pa-spinner" aria-hidden />
        <h1 className="pa-scoring-title">Running your audit…</h1>
        <ul className="pa-scoring-list">
          {SCORING_LINES.map((l, i) => (
            <li key={l} style={{ animationDelay: `${i * 0.55}s` }}><span aria-hidden>✓</span>{l}</li>
          ))}
        </ul>
      </main>
    );
  }

  /* ───────── Results ───────── */
  if (phase === "done" && result) return <Results input={result.input} r={result.r} emailFailed={emailFailed} onApply={prefillApplication} />;

  /* ───────── Intro (same look as the Blueprint sign-up page: .bp styles in globals.css) ───────── */
  if (!started) {
    return (
      <main className="wrap macros lp apply-lp macros-lp bp pa">
        <div className="bp-grid" aria-hidden />
        <header className="bp-hero">
          <p className="bp-pill"><span aria-hidden />{AUDIT.pill}</p>
          <h1 className="bp-title">The Physique <em>Audit</em></h1>
          <p className="lead">{AUDIT.intro}</p>
          <button type="button" className="btn-cta bp-top-cta" onClick={start}>{AUDIT.startButton}</button>
        </header>

        <div className="pa-preview" aria-hidden>
          <p className="bp-preview-title">Your physique score</p>
          <div className="pa-preview-ring">
            <Ring score={62} size={132} />
            <span className="pa-preview-num mp-blur">62</span>
          </div>
          <div className="pa-preview-bars">
            {[["Training", 55], ["Nutrition", 35], ["Consistency", 70], ["Recovery", 80]].map(([label, w]) => (
              <div key={label} className="pa-preview-row"><span>{label}</span><i><b style={{ width: `${w}%` }} /></i></div>
            ))}
          </div>
          <p className="bp-preview-note">Your score and bottleneck show up here</p>
        </div>

        <div className="bp-stats">
          {AUDIT.stats.map((st) => (
            <div key={st.label} className="bp-stat"><b>{st.value}</b><span>{st.label}</span></div>
          ))}
        </div>

        <h2 className="bp-h2">What you <em>get</em></h2>
        <ol className="bp-list">
          {AUDIT.gets.map((g, i) => (
            <li key={g.name} className="bp-item">
              <span className="bp-num" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              <div className="bp-item-body bp-item-plain">
                <p className="bp-item-name">{g.name}</p>
                <p className="bp-item-text">{g.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="pa-story">
          <div className="pa-story-photos">
            {[["skinny", "Skinny"], ["heavy", "205 lb"], ["now", "Now"]].map(([f, label]) => (
              <figure key={f}><img src={`/images/transformation/${f}.webp`} alt={`Coach Tyler: ${label}`} width={640} height={800} loading="lazy" /><figcaption>{label}</figcaption></figure>
            ))}
          </div>
          <p className="bp-coach-quote">{AUDIT.coachQuote}</p>
          <p className="bp-coach-name">Tyler · {site.brand}</p>
        </div>

        <button type="button" className="btn-cta bp-bottom-cta" onClick={start}>{AUDIT.startButton}</button>
        <p className="hero-note bp-center">{AUDIT.note}</p>
      </main>
    );
  }

  /* ───────── Quiz ───────── */
  const pctDone = Math.round(((idx + 1) / AUDIT_STEPS.length) * 100);
  const needsButton = stepId === "weight" || isLast;

  return (
    <main className="wrap apply macros lp apply-lp macros-lp pa pa-quiz">
      <div ref={topRef} style={{ scrollMarginTop: 72 }} />
      <header className="apply-head">
        <p className="kicker">{site.brand}</p>
        <h1 className="apply-title">The Physique <em>Audit</em></h1>
      </header>

      <div className="apply-card card-lp">
        <div className="progress" aria-hidden>
          <div className="progress-bar" style={{ width: `${pctDone}%` }} />
        </div>
        <div className="progress-row">
          {idx > 0 ? <button type="button" className="back" onClick={() => goTo(idx - 1)}>← Back</button> : <span />}
          <span className="progress-label">{isLast ? "Last step" : `Question ${idx + 1} of ${QUESTION_COUNT}`}</span>
        </div>

        <form onSubmit={submit} noValidate className="step-form">
          <div className="step" key={stepId}>
            {stepId === "goal" && (
              <fieldset>
                <legend className="q">What&apos;s your main goal?</legend>
                <div className="choices">
                  {AUDIT_GOALS.map((o) => (
                    <button type="button" key={o.value} className={`choice long ${a.goal === o.value ? "on" : ""}`} aria-pressed={a.goal === o.value} onClick={() => pick("goal", o.value)}>
                      <span className="choice-text"><span className="choice-title">{o.label}</span><span className="choice-detail">{o.detail}</span></span>
                    </button>
                  ))}
                </div>
                {err("goal")}
              </fieldset>
            )}

            {stepId === "bodyType" && (
              <fieldset>
                <legend className="q">Which one looks most like you right now?</legend>
                <p className="hint">Tap the closest match.</p>
                <div className="body-grid">
                  {BODY_TYPES.male.map((b) => {
                    const on = a.bodyFatPct === String(b.pct);
                    return (
                      <button type="button" key={b.pct} className={`body-card ${on ? "on" : ""}`} aria-pressed={on} aria-label={`About ${b.pct}% body fat: ${b.label}`} onClick={() => pick("bodyFatPct", String(b.pct))}>
                        <img className="body-fig" src={`/images/bodytypes/m${b.pct}.webp`} alt="" width={360} height={480} />
                        <span className="body-pct">{b.pct}%</span>
                        <span className="body-label">{b.label}</span>
                      </button>
                    );
                  })}
                </div>
                {err("bodyType")}
              </fieldset>
            )}

            {stepId === "weight" && (
              <div>
                <label htmlFor="weightLb" className="q">What do you weigh right now?</label>
                <p className="hint">I&apos;ll use it to set your protein target.</p>
                <div className="unit-input">
                  <input id="weightLb" inputMode="decimal" autoFocus placeholder="e.g. 180" value={a.weightLb} onChange={(e) => set("weightLb", e.target.value.replace(/[^\d.]/g, "").slice(0, 5))} />
                  <span>lbs</span>
                </div>
                {err("weight")}
              </div>
            )}

            {question && (
              <fieldset>
                <legend className="q">{question.q}</legend>
                {question.hint && <p className="hint">{question.hint}</p>}
                <div className="choices">
                  {question.options.map((o) => (
                    <button type="button" key={o.value} className={`choice ${a[question.id] === o.value ? "on" : ""}`} aria-pressed={a[question.id] === o.value} onClick={() => pick(question.id, o.value)}>
                      <span className="choice-text"><span className="choice-title">{o.label}</span></span>
                    </button>
                  ))}
                </div>
                {err(question.id)}
              </fieldset>
            )}

            {contextId && (
              <fieldset>
                <legend className="q">{CONTEXT[contextId].q}</legend>
                {CONTEXT[contextId].hint && <p className="hint">{CONTEXT[contextId].hint}</p>}
                <div className="choices">
                  {CONTEXT[contextId].options.map((o) => (
                    <button type="button" key={o.value} className={`choice ${a[contextId] === o.value ? "on" : ""}`} aria-pressed={a[contextId] === o.value} onClick={() => pick(contextId, o.value)}>
                      <span className="choice-text"><span className="choice-title">{o.label}</span></span>
                    </button>
                  ))}
                </div>
                {err(contextId)}
              </fieldset>
            )}

            {isLast && (
              <div>
                <p className="q">Your audit is ready. Where should I send it?</p>
                <p className="hint">You&apos;ll see your results on the next screen, and I&apos;ll email you a copy.</p>
                <div className="field">
                  <label htmlFor="name">First name</label>
                  <input id="name" autoComplete="given-name" value={a.name} onChange={(e) => set("name", e.target.value)} placeholder="Your first name" />
                  {err("name")}
                </div>
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input id="email" type="email" autoComplete="email" inputMode="email" value={a.email} onChange={(e) => set("email", e.target.value)} placeholder="you@email.com" />
                  {err("email")}
                </div>
                <div className="hp" aria-hidden>
                  <label htmlFor="company">Company</label>
                  <input id="company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
              </div>
            )}
          </div>

          {needsButton && <button type="submit" className="btn-cta submit">{isLast ? "Show my results →" : "Continue →"}</button>}
          {isLast && <p className="privacy">No spam. Your info stays private.</p>}
        </form>
      </div>
    </main>
  );
}

/** The score ring: a track with a glowing arc for the score (out of 100). */
function Ring({ score, size = 200, animate = false }: { score: number; size?: number; animate?: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(animate ? 0 : score);
  useEffect(() => {
    if (!animate) return;
    const t = setTimeout(() => setShown(score), 120);
    return () => clearTimeout(t);
  }, [animate, score]);
  return (
    <svg className="pa-ring" width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <defs>
        <linearGradient id="pa-ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8fbddf" />
          <stop offset="100%" stopColor="#ffe7ab" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#1f2530" strokeWidth="9" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="url(#pa-ring-grad)" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} transform="rotate(-90 60 60)" className="pa-ring-arc" />
    </svg>
  );
}

/** Counts up from 0 to the score when the results open. */
function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return setN(to);
    const startAt = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startAt) / 1100);
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}

function Results({ input, r, emailFailed, onApply }: { input: AuditInput; r: AuditResult; emailFailed: boolean; onApply: () => void }) {
  const [bars, setBars] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBars(true), 200);
    return () => clearTimeout(t);
  }, []);
  const charlie = site.results.featured;

  return (
    <main className="wrap macros lp apply-lp macros-lp macros-results pa pa-results">
      <p className="kicker">Your Physique Audit</p>
      <h1 className="title">{input.firstName}, here&apos;s your <em>audit</em></h1>

      <section className="pa-score">
        <div className="pa-score-ring">
          <Ring score={r.score} animate />
          <div className="pa-score-num"><b><CountUp to={r.score} /></b><span>out of 100</span></div>
        </div>
        <p className="pa-verdict">{r.verdict}</p>
      </section>

      <section className="pa-bottleneck">
        <p className="pa-label">Your #1 bottleneck</p>
        <h2>{r.title}</h2>
        <p>{r.why}</p>
        {r.duration && <p className="pa-duration">{r.duration}</p>}
      </section>

      <section className="m-section">
        <h2 className="m-h2">Your 5 areas</h2>
        <div className="pa-areas">
          {r.areas.map((ar) => (
            <div key={ar.key} className={`pa-area ${band(ar.score)} ${ar.key === r.bottleneckArea ? "leak" : ""}`}>
              <div className="pa-area-top">
                <span className="pa-area-name">{ar.label}{ar.key === r.bottleneckArea && <em>Biggest leak</em>}</span>
                <span className="pa-area-score"><b>{fmt(ar.score)}</b>/10</span>
              </div>
              <div className="pa-bar"><span style={{ width: bars ? `${Math.max(4, ar.score * 10)}%` : "0%" }} /></div>
            </div>
          ))}
        </div>
      </section>

      <section className="m-section">
        <h2 className="m-h2">Your exact next steps this week</h2>
        <ol className="pa-fixes">
          {r.fixes.map((f, i) => (
            <li key={f}><span aria-hidden>{i + 1}</span><p>{f}</p></li>
          ))}
        </ol>
        <div className="pa-protein">
          <div><b>{r.proteinG} g</b><span>Protein a day</span></div>
          <p>Your daily protein target, based on your weight and about {r.bodyFatPct}% body fat. Hit it every day, whatever else happens.</p>
        </div>
        <p className="m-fine">Do these three things for the next 7 days. Nothing else yet.</p>
      </section>

      {r.gaps.length > 0 && (
        <section className="m-section">
          <h2 className="m-h2">Also holding you back</h2>
          <ul className="pa-gaps">
            {r.gaps.map((g) => (
              <li key={g}><span aria-hidden>!</span><p>{g}</p></li>
            ))}
          </ul>
          <p className="m-fine">These come after your bottleneck. Fixing them in the right order matters as much as fixing them, and trying to fix them all at once is why most guys quit.</p>
        </section>
      )}

      <section className="m-bridge pa-bridge">
        <h2 className="m-h2">Want me to fix this with you?</h2>
        <p>The audit tells you what&apos;s wrong and where to start. Here&apos;s what a quiz can&apos;t build for you:</p>
        <ul className="pa-beyond">
          {BEYOND_AUDIT.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <p>That&apos;s what coaching is. I build your training and nutrition around your results, check in with you every week and adjust the plan as you go.</p>
        <figure className="m-client">
          <p className="m-client-label">What a client did with a plan</p>
          <img src={charlie.image} alt={`Client weigh-in chart: ${charlie.headline}`} loading="lazy" />
          <figcaption><strong>{charlie.name} · {charlie.headline}</strong></figcaption>
        </figure>
        <Link href="/apply?source=physique-audit" className="btn-cta" onClick={onApply}>Apply for 1:1 coaching →</Link>
        <p className="m-vary">{AUDIT.resultsVary}</p>
      </section>

      <p className="m-emailed">
        {emailFailed ? "I couldn't email your results right now. Screenshot this page so you have them." : `📩 I also emailed a copy to ${input.email}.`}
      </p>
      <p className="m-disclaimer">{AUDIT.disclaimer}</p>
    </main>
  );
}
