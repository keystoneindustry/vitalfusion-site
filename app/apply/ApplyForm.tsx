"use client";

import { readAttribution } from "@/app/components/Attribution";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AGE_RANGES,
  FITNESS_LEVELS,
  GOALS,
  INVEST_OPTIONS,
  OBSTACLES,
  QUESTIONS,
  STEPS,
  validateApplication,
  type FieldErrors,
} from "@/lib/application";

// One question per screen. Name + email come first and are saved right away as a partial lead
// (app/api/apply/partial), then every later screen updates it. Single-choice questions advance on tap.

type Answers = {
  fullName: string;
  email: string;
  ageRange: string;
  fitnessLevel: string;
  goal: string;
  goalDetails: string;
  obstacles: string[];
  otherObstacle: string;
  whyNow: string;
  invest: string;
  phone: string;
  instagram: string;
};

const EMPTY: Answers = {
  fullName: "",
  email: "",
  ageRange: "",
  fitnessLevel: "",
  goal: "",
  goalDetails: "",
  obstacles: [],
  otherObstacle: "",
  whyNow: "",
  invest: "",
  phone: "",
  instagram: "",
};

const SAVE_KEY = "vf-apply-progress"; // also written by the Nutrition Plan Calculator to pre-fill
const LAST = STEPS.length - 1;

function errorsForStep(a: Answers, step: number): FieldErrors {
  const res = validateApplication(a);
  if (res.ok) return {};
  const out: FieldErrors = {};
  for (const k of STEPS[step]) if (res.errors[k]) out[k] = res.errors[k];
  return out;
}

export default function ApplyForm({
  source,
  initialAge = "",
  resumeId = "",
  embedded = false,
}: {
  source: string;
  initialAge?: string;
  resumeId?: string;
  /** On the homepage: no page header, and the outer tag is a <div> instead of <main>. */
  embedded?: boolean;
}) {
  const Wrap = embedded ? "div" : "main";
  const [a, setA] = useState<Answers>(initialAge ? { ...EMPTY, ageRange: initialAge } : EMPTY);
  const [step, setStep] = useState(0);
  const [draftId, setDraftId] = useState("");
  // A resumed application keeps the source it was started from (e.g. Instagram), not the email link's.
  const [startSource, setStartSource] = useState("");
  const src = startSource || source;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "saving" | "sending" | "done">("idle");
  const [formError, setFormError] = useState("");
  const [company, setCompany] = useState(""); // honeypot
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Restore progress: from a "finish your application" email link (?resume=id), or the same tab after a refresh.
  useEffect(() => {
    let saved: { a?: Partial<Answers>; step?: number; draftId?: string; source?: string } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(SAVE_KEY) || "null");
    } catch {}
    if (saved?.a) {
      setA({ ...EMPTY, ...saved.a, ...(initialAge ? { ageRange: initialAge } : {}) });
      setStep(Math.min(Math.max(0, saved.step ?? 0), LAST));
      if (saved.draftId) setDraftId(saved.draftId);
      if (saved.source) setStartSource(saved.source);
    }
    if (!resumeId) return;
    fetch(`/api/apply/partial?id=${encodeURIComponent(resumeId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { draftId: string; step: number; source?: string | null; answers: Partial<Answers> } | null) => {
        if (!d) return;
        const ans = { ...EMPTY, ...d.answers };
        if (typeof ans.instagram === "string") ans.instagram = ans.instagram.replace(/^@/, "");
        setA(ans);
        setDraftId(d.draftId);
        if (d.source) setStartSource(d.source);
        // Back to the first question they hadn't answered yet.
        const firstOpen = STEPS.findIndex((_, i) => Object.keys(errorsForStep(ans, i)).length > 0);
        setStep(firstOpen === -1 ? LAST : Math.max(1, firstOpen));
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (status === "done") return;
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ a, step, draftId, source: src }));
    } catch {}
  }, [a, step, draftId, src, status]);

  function set<K extends keyof Answers>(k: K, v: Answers[K]) {
    setA((prev) => ({ ...prev, [k]: v }));
    if (errors[k as keyof FieldErrors]) setErrors((e) => ({ ...e, [k]: undefined }));
  }

  /** Saves what they've answered so far (partial lead). Returns the draft id. */
  async function savePartial(ans: Answers, reached: number, id: string): Promise<string> {
    try {
      const r = await fetch("/api/apply/partial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ ...ans, step: reached, draftId: id || undefined, company, source: src, attr: readAttribution() }),
      });
      const json = (await r.json().catch(() => ({}))) as { draftId?: string | null };
      if (json.draftId) {
        setDraftId(json.draftId);
        return json.draftId;
      }
    } catch {}
    return id;
  }

  function goTo(n: number) {
    setErrors({});
    setFormError("");
    setStep(n);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function next() {
    const errs = errorsForStep(a, step);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    const to = Math.min(step + 1, LAST);
    if (step === 0 && !draftId) {
      // First screen: wait for the save so the draft exists before the next answers update it.
      setStatus("saving");
      await savePartial(a, to, draftId);
      setStatus("idle");
    } else {
      void savePartial(a, to, draftId);
    }
    goTo(to);
  }

  // Single-choice: select, show the highlight briefly, then move on.
  function pick(k: "ageRange" | "fitnessLevel" | "invest", v: string) {
    const updated = { ...a, [k]: v };
    setA(updated);
    setErrors({});
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      void savePartial(updated, step + 1, draftId);
      goTo(step + 1);
    }, 280);
  }

  function toggleObstacle(v: string) {
    const has = a.obstacles.includes(v);
    set("obstacles", has ? a.obstacles.filter((x) => x !== v) : [...a.obstacles, v]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step !== LAST) return next();
    const res = validateApplication(a);
    if (!res.ok) {
      // Jump back to the first step that has a problem.
      const bad = Math.max(0, STEPS.findIndex((keys) => keys.some((k) => res.errors[k])));
      setStep(bad);
      setErrors(errorsForStep(a, bad));
      return;
    }
    setStatus("sending");
    setFormError("");
    try {
      const r = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...a, draftId: draftId || undefined, company, source: src, attr: readAttribution() }),
      });
      const json = await r.json().catch(() => ({}));
      if (r.ok) {
        setStatus("done");
        try {
          sessionStorage.removeItem(SAVE_KEY);
        } catch {}
        // Straight on to booking the strategy call (their name and email are filled in for them there).
        // Someone who said "No" to investing sees the plain "application received" message instead.
        // Only the stand-alone application (/apply, the video funnel) does this; the one on the homepage
        // keeps its plain "application received" ending.
        if (!embedded && a.invest !== "no") {
          try {
            sessionStorage.setItem("vf-book", JSON.stringify({ name: a.fullName.trim(), email: a.email.trim() }));
          } catch {}
          window.location.assign("/book");
          return;
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setFormError(json.error ?? "Something went wrong. Please try again.");
      if (json.errors) setErrors(json.errors);
      setStatus("idle");
    } catch {
      setFormError("Couldn't reach the server. Check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <Wrap className={embedded ? "apply-lp apply-embed apply-done center" : "wrap center lp apply-lp apply-solo apply-done"}>
        <div className="check" aria-hidden>✓</div>
        <p className="kicker">Thank you</p>
        <h1 className="title">Application <em>received.</em></h1>
        <div className="card card-lp">
          <p className="thanks">
            Thank you for applying. We&apos;ll review your information and see if one-on-one coaching
            is the right fit for your goals. We&apos;ll reach out soon to schedule your consultation call.
          </p>
          <p className="thanks thanks-email">Check your email for additional information.</p>
        </div>
      </Wrap>
    );
  }

  const err = (k: keyof FieldErrors) =>
    errors[k] ? <p className="err" role="alert">{errors[k]}</p> : null;
  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  const terms = (
    <>
      <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a> and{" "}
      <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
    </>
  );

  return (
    <Wrap className={embedded ? "apply-lp apply-embed" : "wrap apply lp apply-lp apply-solo apply-v3"}>
      <div ref={topRef} className="apply-top" />

      <div className="apply-card card-lp">
      {embedded ? (
        // Homepage: the Dec 16 look (title, one segment per question, Back at the top).
        <>
          <div className="embed-head">
            <p className="embed-title">Apply for <em>1:1 coaching</em></p>
          </div>
          <div className="progress-segs" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={i < step ? "done" : i === step ? "now" : ""} />
            ))}
          </div>
          <div className="progress-row">
            {step > 0 ? (
              <button type="button" className="back" onClick={() => goTo(step - 1)}>← Back</button>
            ) : (
              <span />
            )}
            <span className="progress-label">Question {step + 1} of {STEPS.length}</span>
          </div>
        </>
      ) : (
        // /apply (the video funnel): headline inside the card, count and one progress bar.
        <div className="form-head">
          <h1 className="form-title"><em>Apply here</em> for 1:1 coaching</h1>
          <p className="form-sub">Online 1:1 physique coaching · Takes 60 seconds</p>
          <p className="form-count">{step + 1} / {STEPS.length}</p>
          <div className="form-bar" aria-hidden><span style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      <form onSubmit={submit} noValidate className="step-form">
        <div className="step" key={step}>
          {step === 0 && (
            <div>
              <p className="q">{QUESTIONS.contact}</p>
              {QUESTIONS.contactHint && <p className="hint">{QUESTIONS.contactHint}</p>}
              <div className="field">
                <label htmlFor="fullName">Full Name</label>
                <input id="fullName" autoComplete="name" value={a.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="John Doe" />
                {err("fullName")}
              </div>
              <div className="field">
                <label htmlFor="email">Email Address</label>
                <input id="email" type="email" autoComplete="email" inputMode="email" value={a.email} onChange={(e) => set("email", e.target.value)} placeholder="john@example.com" />
                {err("email")}
              </div>
              <div className="hp" aria-hidden>
                <label htmlFor="company">Company</label>
                <input id="company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
            </div>
          )}

          {step === 1 && (
            <fieldset>
              <legend className="q">{QUESTIONS.ageRange}</legend>
              <div className="choices">
                {AGE_RANGES.map((v) => (
                  <button
                    type="button"
                    key={v}
                    className={`choice ${a.ageRange === v ? "on" : ""}`}
                    aria-pressed={a.ageRange === v}
                    onClick={() => pick("ageRange", v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              {err("ageRange")}
            </fieldset>
          )}

          {step === 2 && (
            <fieldset>
              <legend className="q">{QUESTIONS.fitnessLevel}</legend>
              <div className="choices">
                {FITNESS_LEVELS.map((l) => (
                  <button
                    type="button"
                    key={l.value}
                    className={`choice long ${a.fitnessLevel === l.value ? "on" : ""}`}
                    aria-pressed={a.fitnessLevel === l.value}
                    onClick={() => pick("fitnessLevel", l.value)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              {err("fitnessLevel")}
            </fieldset>
          )}

          {step === 3 && (
            <fieldset>
              <legend className="q">{QUESTIONS.goal}</legend>
              <div className="choices">
                {GOALS.map((g) => (
                  <button
                    type="button"
                    key={g.value}
                    className={`choice ${"detail" in g ? "long" : ""} ${a.goal === g.value ? "on" : ""}`}
                    aria-pressed={a.goal === g.value}
                    onClick={() => set("goal", g.value)}
                  >
                    <span className="choice-text">
                      <span className="choice-title">{g.label}</span>
                      {"detail" in g && <span className="choice-detail">{g.detail}</span>}
                    </span>
                  </button>
                ))}
              </div>
              {err("goal")}
              <div className="other-box">
                <label htmlFor="goalDetails">Anything more specific? <span className="muted">(Optional)</span></label>
                <textarea
                  id="goalDetails"
                  rows={3}
                  maxLength={2000}
                  value={a.goalDetails}
                  onChange={(e) => set("goalDetails", e.target.value)}
                  placeholder="e.g. lose 20 lbs before summer, fit into my old suits..."
                />
                {err("goalDetails")}
              </div>
            </fieldset>
          )}

          {step === 4 && (
            <fieldset>
              <legend className="q">{QUESTIONS.obstacles}</legend>
              <p className="hint">Select all that apply</p>
              <div className="choices">
                {OBSTACLES.map((h) => {
                  const on = a.obstacles.includes(h.value);
                  return (
                    <button
                      type="button"
                      key={h.value}
                      className={`choice multi ${on ? "on" : ""}`}
                      aria-pressed={on}
                      onClick={() => toggleObstacle(h.value)}
                    >
                      <span className="tick" aria-hidden>{on ? "✓" : ""}</span>
                      {h.label}
                    </button>
                  );
                })}
              </div>
              {err("obstacles")}
              {a.obstacles.includes("other") && (
                <div className="other-box">
                  <label htmlFor="otherObstacle">What else has gotten in the way?</label>
                  <input
                    id="otherObstacle"
                    autoFocus
                    maxLength={300}
                    value={a.otherObstacle}
                    onChange={(e) => set("otherObstacle", e.target.value)}
                    placeholder="e.g. travel for work, injuries, kids' schedules..."
                  />
                  {err("otherObstacle")}
                </div>
              )}
            </fieldset>
          )}

          {step === 5 && (
            <div>
              <label htmlFor="whyNow" className="q">{QUESTIONS.whyNow}</label>
              <textarea
                id="whyNow"
                rows={5}
                maxLength={2000}
                autoFocus
                value={a.whyNow}
                onChange={(e) => set("whyNow", e.target.value)}
                placeholder="e.g. more energy for my kids, feeling confident in photos, not dreading the beach..."
              />
              {err("whyNow")}
            </div>
          )}

          {step === 6 && (
            <fieldset>
              <legend className="q">{QUESTIONS.invest}</legend>
              <div className="choices">
                {INVEST_OPTIONS.map((o) => (
                  <button
                    type="button"
                    key={o.value}
                    className={`choice ${embedded ? "" : "long"} ${a.invest === o.value ? "on" : ""}`}
                    aria-pressed={a.invest === o.value}
                    onClick={() => pick("invest", o.value)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              {err("invest")}
            </fieldset>
          )}

          {step === 7 && (
            <div>
              <p className="q">{QUESTIONS.phone}</p>
              <div className="field">
                <label htmlFor="phone">Phone Number</label>
                <input id="phone" type="tel" autoComplete="tel" inputMode="tel" value={a.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 (555) 123-4567" />
                {err("phone")}
              </div>
              <div className="field">
                <label htmlFor="instagram">Instagram or Facebook Handle <span className="muted">(Optional)</span></label>
                <input id="instagram" autoCapitalize="none" autoCorrect="off" maxLength={80} value={a.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@yourusername" />
                {err("instagram")}
              </div>
            </div>
          )}
        </div>

        {formError && <p className="err form-err" role="alert">{formError}</p>}

        {embedded ? (
          step !== 1 && step !== 2 && step !== 6 && (
            <button type="submit" className="btn-cta submit" disabled={status === "sending" || status === "saving"}>
              {step === LAST ? (status === "sending" ? "Submitting…" : "Submit Application") : <>Continue <span aria-hidden>→</span></>}
            </button>
          )
        ) : (
          <div className="form-actions">
            {step > 0 && <button type="button" className="back" onClick={() => goTo(step - 1)}>Back</button>}
            {step !== 1 && step !== 2 && step !== 6 && (
              <button type="submit" className="btn-cta submit" disabled={status === "sending" || status === "saving"}>
                {step === LAST ? (status === "sending" ? "Submitting…" : "Submit Application") : "Continue"}
              </button>
            )}
          </div>
        )}
        {step === 0 && <p className="privacy">By continuing, you agree to our {terms}.</p>}
        {step === LAST && <p className="privacy">By applying, you agree to our {terms}.</p>}
      </form>
      </div>
    </Wrap>
  );
}
