"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { readAttribution } from "@/app/components/Attribution";
import Rich from "@/app/components/Rich";
import { challenge as C } from "@/content/challenge";
import { CHALLENGE_AGES, CHALLENGE_BLOCKS, CHALLENGE_GOALS, CHALLENGE_START, startQuestion, validateChallengeLead, type ChallengeErrors } from "@/lib/challenge";
import { loadPixel, trackLead } from "@/lib/pixel";

type Tap = "goal" | "age" | "block" | "start";
const BLANK = { goal: "", age: "", block: "", start: "", name: "", phone: "", email: "", social: "", company: "" };

/** Four taps, then contact details. Tapping an answer moves on by itself. */
export default function ChallengeForm({ source, started, smsTo }: { source: string; started: boolean; smsTo: string }) {
  const [a, setA] = useState(BLANK);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<ChallengeErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moved = useRef(false);

  const taps: { key: Tap; q: string; hint?: string; options: readonly { value: string; label: string }[] }[] = [
    { key: "goal", q: "What's your main goal?", options: CHALLENGE_GOALS },
    { key: "age", q: "How old are you?", hint: C.form.ageHint, options: CHALLENGE_AGES },
    { key: "block", q: "What's stopped you before?", options: CHALLENGE_BLOCKS },
    { key: "start", q: startQuestion(started), options: CHALLENGE_START },
  ];
  const total = taps.length + 1;
  const tap = taps[step];

  useEffect(() => loadPixel(), []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // Keep the card in view and move keyboard / screen-reader focus to the new question (not on first load).
  useEffect(() => {
    if (!moved.current) return;
    const el = card.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < 60) el.scrollIntoView({ block: "start", behavior: "smooth" });
    el.querySelector<HTMLElement>("[data-q]")?.focus({ preventScroll: true });
  }, [step, done]);

  const go = (n: number) => { moved.current = true; setStep(n); };
  const set = (k: keyof typeof BLANK, v: string) => {
    setA((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };
  const choose = (k: Tap, v: string) => {
    set(k, v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => go(step + 1), 220);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (tap || busy) return;
    setFormError("");
    const v = validateChallengeLead(a);
    if (!v.ok) {
      setErrors(v.errors);
      const first = (["name", "phone", "email", "social"] as const).find((k) => v.errors[k]);
      if (first) document.getElementById(`ch-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/challenge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...a, source, attr: readAttribution() }) });
      const j = (await res.json().catch(() => ({}))) as { error?: string; errors?: ChallengeErrors };
      if (!res.ok) {
        if (j.errors) setErrors(j.errors);
        setFormError(j.error || "Something went wrong. Please try again.");
      } else {
        moved.current = true;
        setDone(true);
        if (!a.company) trackLead();
      }
    } catch {
      setFormError("I couldn't send that. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (done) {
    const first = a.name.trim().split(/\s+/)[0];
    return (
      <div className="ch-card ch-done" ref={card}>
        <p className="ch-tick" aria-hidden>✓</p>
        <h2 className="ch-form-title" tabIndex={-1} data-q>{C.done.title}{first ? `, ${first}` : ""}</h2>
        <p className="ch-done-text">{C.done.text}</p>
        <p className="ch-done-fast">{C.done.fast}</p>
        <a className="btn-cta" href={`sms:${smsTo}?&body=${encodeURIComponent(C.done.message.replace("{name}", first || "me"))}`}>{C.done.button}</a>
      </div>
    );
  }

  const field = (k: "name" | "phone" | "email" | "social", label: string, props: React.InputHTMLAttributes<HTMLInputElement>, optional = false) => (
    <div className="field">
      <label htmlFor={`ch-${k}`}>{label}{optional && <span className="muted"> (optional)</span>}</label>
      <input id={`ch-${k}`} value={a[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `ch-${k}-err` : undefined} {...props} />
      {errors[k] && <p className="err" id={`ch-${k}-err`} role="alert">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="ch-card" ref={card}>
      <h2 className="ch-form-title"><Rich text={C.form.title} /></h2>
      <p className="ch-form-sub">{C.form.sub}</p>
      <div className="ch-bar" role="progressbar" aria-label="Sign-up progress" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
        <span style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <form onSubmit={submit} noValidate>
        {tap ? (
          <div key={tap.key} role="group" aria-labelledby="ch-q" className="ch-step">
            <p className="ch-q" id="ch-q" tabIndex={-1} data-q>{tap.q}</p>
            {tap.hint && <p className="ch-hint">{tap.hint}</p>}
            <div className="ch-choices">
              {tap.options.map((o) => (
                <button type="button" key={o.value} className={`ch-choice ${a[tap.key] === o.value ? "on" : ""}`} aria-pressed={a[tap.key] === o.value} onClick={() => choose(tap.key, o.value)}>
                  <span>{o.label}</span><i aria-hidden>→</i>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="ch-step">
            <p className="ch-q" tabIndex={-1} data-q>{C.form.contactTitle}</p>
            <p className="ch-hint">{C.form.contactHint}</p>
            {field("name", "Name", { autoComplete: "name", placeholder: "Your name" })}
            {field("phone", "Phone number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "(555) 123-4567" })}
            {field("email", "Email", { type: "email", inputMode: "email", autoComplete: "email", placeholder: "you@email.com" })}
            {field("social", "Instagram or Facebook", { autoCapitalize: "none", autoCorrect: "off", placeholder: "@yourusername", maxLength: 80 }, true)}
            <div className="hp" aria-hidden>
              <label htmlFor="ch-company">Company</label>
              <input id="ch-company" tabIndex={-1} autoComplete="off" value={a.company} onChange={(e) => set("company", e.target.value)} />
            </div>
            {formError && <p className="err" role="alert">{formError}</p>}
            <button type="submit" className="btn-cta" disabled={busy}>{busy ? "Sending…" : C.form.button}</button>
            <p className="ch-consent">{C.form.consent} <a href="/terms" target="_blank" rel="noopener">Terms</a> · <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
          </div>
        )}
        {step > 0 && <button type="button" className="ch-back" onClick={() => go(step - 1)}>← Back</button>}
      </form>
    </div>
  );
}
