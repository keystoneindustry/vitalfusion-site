"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { agreementSections, dollars, INTRO, PARQ_QUESTIONS } from "@/lib/agreement";
import { dayNinety, formsText, smsLink } from "@/lib/challenge";
import { formatDate } from "@/lib/dates";
import { parseNewClient, PAY_OPTIONS, paymentLines, termsOf, workedOutEnd, type NewClientErrors, type NewClientInput } from "@/lib/new-client";
import { addClientAction, type AddResult } from "./actions";

const LENGTHS = [
  { label: "3 months", length: "3", unit: "months" },
  { label: "6 months", length: "6", unit: "months" },
  { label: "12 months", length: "12", unit: "months" },
  { label: "12 weeks", length: "12", unit: "weeks" },
] as const;

function Err({ text }: { text?: string }) {
  return text ? <span className="err">{text}</span> : null;
}

/** Price defaults for The 90-Day Challenge; when given, the length is fixed at 90 days and the forms go to its own tab. */
type Challenge = { start: string; price: string; planTotal: string; planPayments: string };

export default function NewClientForm({ today, drive, challenge, prefill }: { today: string; drive: boolean; challenge?: Challenge; prefill?: { name: string; email: string; phone: string } }) {
  const program = challenge ? ("challenge" as const) : null;
  const back = challenge ? "/coach/challenge" : "/coach/roster";
  const [f, setF] = useState<NewClientInput>({
    ...{ name: "", email: "", phone: "", ...prefill },
    ...(challenge ? { start: challenge.start, length: "13", unit: "weeks" as const, end: dayNinety(challenge.start), price: challenge.price, payments: challenge.planPayments || "3", firstDue: today } : { start: today, length: "6", unit: "months" as const, end: "", price: "", payments: "6", firstDue: "" }),
    kind: "package",
    pay: "full_direct",
    down: "",
    downDue: today,
    note: "",
  });
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<NewClientErrors>({});
  const [send, setSend] = useState(true);
  const [result, setResult] = useState<AddResult | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<NewClientInput>) => setF((old) => ({ ...old, ...patch }));

  // Challenge: switching between paid in full and a plan swaps in that option's saved price, unless it was typed over.
  const pickPay = (pay: NewClientInput["pay"]) => {
    if (!challenge) return set({ pay });
    const saved = (x: NewClientInput["pay"]) => (x === "plan" || x === "deposit_plan" ? challenge.planTotal || challenge.price : challenge.price);
    set({ pay, ...(f.price === saved(f.pay) || !f.price ? { price: saved(pay) } : {}) });
  };

  const parsed = useMemo(() => parseNewClient(f, today), [f, today]);
  const autoEnd = workedOutEnd(f.start, f.length, f.unit);
  const isPlan = f.pay === "plan" || f.pay === "deposit_plan";
  const lines = parsed.client ? paymentLines(parsed.client) : [];
  const lastDue = lines.length ? lines[lines.length - 1].due : null;
  const pastEnd = Boolean(parsed.client?.end_date && lastDue && lastDue > parsed.client.end_date);
  const monthlyCount = lines.filter((l) => l.label.startsWith("Payment")).length;

  const keyParagraph = parsed.client
    ? (agreementSections(termsOf(parsed.client, program), { withParq: true })
        .flatMap((x) => x.paragraphs)
        .find((x) => x.startsWith("Coaching package and payment")) ?? "")
    : "";

  if (result?.ok) {
    return (
      <section className="c-panel">
        <div className="c-panel-body">
          <p className="c-summary" style={{ marginBottom: 8 }}>
            <b>{result.name}</b> is {challenge ? "in the challenge" : "added"}.
          </p>
          {result.notes.map((n) => (
            <p key={n} style={{ margin: "0 0 6px", color: "var(--c-text-2)" }}>
              {n}
            </p>
          ))}
          {result.link && f.phone.trim() && (
            <p style={{ margin: "14px 0 0" }}>
              <a className="btn btn-sm" href={smsLink(f.phone, formsText(result.name.split(" ")[0], result.link))}>
                Text them the link too
              </a>
            </p>
          )}
          <p className="c-foot">{challenge ? "They're on your 90 Day Challenge tab now. You'll get an email with the signed PDF when they sign." : "They show under “Waiting for signature” on Clients until they sign. Then they move to your client list and the signed PDF is saved for you."}</p>
          <div className="c-lead-actions" style={{ marginTop: 14 }}>
            <Link href={back} className="btn btn-ghost btn-sm">
              {challenge ? "Back to the challenge" : "Go to clients"}
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => (challenge ? location.assign("/coach/challenge/new") : location.reload())}>
              Add another
            </button>
          </div>
        </div>
      </section>
    );
  }

  const next = () => {
    setErrors(parsed.errors);
    if (parsed.client) {
      setStep(2);
      window.scrollTo({ top: 0 });
    }
  };

  const submit = () =>
    start(async () => {
      const r = await addClientAction(f, send || Boolean(challenge), program);
      setResult(r);
      if (!r.ok && r.errors) {
        setErrors(r.errors);
        setStep(1);
      }
    });

  return (
    <div className="c-new">
      <ol className="c-steps" aria-label="Steps">
        <li aria-current={step === 1 ? "step" : undefined}>
          <span>1</span> Details and terms
        </li>
        <li aria-current={step === 2 ? "step" : undefined}>
          <span>2</span> Check the agreement and send
        </li>
      </ol>

      {step === 1 && (
        <>
          <section className="c-panel">
            <div className="c-panel-head">
              <h2>Who are they?</h2>
            </div>
            <div className="c-panel-body">
              <div className="c-form-3">
                <div className="field">
                  <label htmlFor="nc-name">Full name</label>
                  <input id="nc-name" value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
                  <Err text={errors.name} />
                </div>
                <div className="field">
                  <label htmlFor="nc-email">Email</label>
                  <input id="nc-email" type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} autoComplete="off" />
                  <span className="hint">The agreement goes here. Use the one they pay with.</span>
                  <Err text={errors.email} />
                </div>
                <div className="field">
                  <label htmlFor="nc-phone">Phone {challenge ? "(to text them)" : "(optional)"}</label>
                  <input id="nc-phone" type="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="off" />
                  <Err text={errors.phone} />
                </div>
              </div>
            </div>
          </section>

          <section className="c-panel">
            <div className="c-panel-head">
              <h2>{challenge ? "Their 90 days" : "Length of coaching"}</h2>
            </div>
            <div className="c-panel-body">
              {challenge ? (
                <div className="c-form-3">
                  <div className="field">
                    <label htmlFor="nc-start">Day 1</label>
                    <input id="nc-start" type="date" value={f.start} onChange={(e) => set({ start: e.target.value, end: /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? dayNinety(e.target.value) : "" })} />
                    <Err text={errors.start} />
                  </div>
                  <div className="field">
                    <span className="label">Day 90</span>
                    <p style={{ margin: "10px 0 0", color: "var(--c-text)" }}>{f.end ? formatDate(f.end) : "–"}</p>
                  </div>
                </div>
              ) : (
              <>
              <div className="chips" style={{ marginBottom: 14 }}>
                {LENGTHS.map((l) => (
                  <button key={l.label} type="button" className="chip" aria-pressed={f.kind === "package" && f.length === l.length && f.unit === l.unit} onClick={() => set({ kind: "package", length: l.length, unit: l.unit, end: "" })}>
                    {l.label}
                  </button>
                ))}
                <button type="button" className="chip" aria-pressed={f.kind === "monthly"} onClick={() => set({ kind: "monthly" })}>
                  Month to month
                </button>
              </div>
              <div className="c-form-3">
                <div className="field">
                  <label htmlFor="nc-start">Coaching starts</label>
                  <input id="nc-start" type="date" value={f.start} onChange={(e) => set({ start: e.target.value, end: "" })} />
                  <Err text={errors.start} />
                </div>
                {f.kind === "package" && (
                  <>
                    <div className="field">
                      <label htmlFor="nc-len">Length</label>
                      <div className="c-inline">
                        <input id="nc-len" inputMode="numeric" value={f.length} onChange={(e) => set({ length: e.target.value, end: "" })} style={{ width: 90 }} />
                        <select value={f.unit} onChange={(e) => set({ unit: e.target.value as "weeks" | "months", end: "" })} aria-label="Weeks or months">
                          <option value="months">months</option>
                          <option value="weeks">weeks</option>
                        </select>
                      </div>
                      <Err text={errors.length} />
                    </div>
                    <div className="field">
                      <label htmlFor="nc-end">Coaching ends</label>
                      <input id="nc-end" type="date" value={f.end || autoEnd} onChange={(e) => set({ end: e.target.value })} />
                      <span className="hint">Worked out from the length. Change it if you need a different day.</span>
                      <Err text={errors.end} />
                    </div>
                  </>
                )}
              </div>
              {f.kind === "monthly" && <p className="c-foot" style={{ margin: 0 }}>No end date and no set price: they pay each month and can cancel before their next billing date.</p>}
              </>
              )}
            </div>
          </section>

          {f.kind === "package" && (
            <section className="c-panel">
              <div className="c-panel-head">
                <h2>How are they paying?</h2>
              </div>
              <div className="c-panel-body">
                <div className="c-options">
                  {PAY_OPTIONS.map((o) => (
                    <button key={o.value} type="button" className="c-option" aria-pressed={f.pay === o.value} onClick={() => pickPay(o.value)}>
                      <b>{o.label}</b>
                      <span>{o.hint}</span>
                    </button>
                  ))}
                </div>

                <div className="c-form-3" style={{ marginTop: 16 }}>
                  <div className="field">
                    <label htmlFor="nc-price">{isPlan ? "Total price ($)" : "Total price ($, optional)"}</label>
                    <input id="nc-price" inputMode="decimal" placeholder="3000" value={f.price} onChange={(e) => set({ price: e.target.value })} />
                    {!isPlan && <span className="hint">Leave empty to keep the price off the agreement.</span>}
                    <Err text={errors.price} />
                  </div>
                  {f.pay === "deposit_plan" && (
                    <>
                      <div className="field">
                        <label htmlFor="nc-down">Money down ($)</label>
                        <input id="nc-down" inputMode="decimal" placeholder="500" value={f.down} onChange={(e) => set({ down: e.target.value })} />
                        <Err text={errors.down} />
                      </div>
                      <div className="field">
                        <label htmlFor="nc-downdue">Money down is due</label>
                        <input id="nc-downdue" type="date" value={f.downDue} onChange={(e) => set({ downDue: e.target.value })} />
                        <Err text={errors.downDue} />
                      </div>
                    </>
                  )}
                </div>
                {isPlan && (
                  <div className="c-form-3">
                    <div className="field">
                      <label htmlFor="nc-pays">Number of monthly payments</label>
                      <input id="nc-pays" inputMode="numeric" value={f.payments} onChange={(e) => set({ payments: e.target.value })} />
                      <span className="hint">This can be longer than the coaching, like 12 payments for 6 months.</span>
                      <Err text={errors.payments} />
                    </div>
                    <div className="field">
                      <label htmlFor="nc-first">First monthly payment due</label>
                      <input id="nc-first" type="date" value={f.firstDue} onChange={(e) => set({ firstDue: e.target.value })} />
                      <span className="hint">The rest fall on the same day each month.</span>
                      <Err text={errors.firstDue} />
                    </div>
                  </div>
                )}

                {isPlan && parsed.client && (
                  <div className="c-schedule">
                    <h3>What they'll pay</h3>
                    <ul>
                      {lines.map((l, i) => (
                        <li key={i}>
                          <span>{l.label}</span>
                          <span>{l.due ? formatDate(l.due) : ""}</span>
                          <b>{l.amount !== null ? dollars(l.amount) : ""}</b>
                        </li>
                      ))}
                    </ul>
                    {pastEnd && (
                      <p className="c-foot">
                        Payments run until {formatDate(lastDue)}, after coaching ends on {formatDate(parsed.client.end_date)}. The agreement says they owe every payment even after coaching has ended.
                      </p>
                    )}
                    {monthlyCount > 4 && (
                      <p className="notice notice-warn" style={{ margin: "12px 0 0" }}>
                        More than 4 payments: a written plan this long can fall under federal lending rules (Truth in Lending), even with no interest. Worth a quick check with a lawyer before you use long plans regularly.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          <div className="c-lead-actions">
            <button type="button" className="btn" onClick={next}>
              Next: check the agreement
            </button>
            {Object.keys(errors).length > 0 && !parsed.client && <span className="small" style={{ color: "var(--c-bad)" }}>A few things above need fixing.</span>}
          </div>
        </>
      )}

      {step === 2 && parsed.client && (
        <>
          <div className="c-grid c-grid-23">
            <section className="c-panel">
              <div className="c-panel-head">
                <h2>{parsed.client.full_name}</h2>
                <button type="button" className="btn-link" onClick={() => setStep(1)}>
                  Change
                </button>
              </div>
              <div className="c-panel-body">
                <p className="c-contact">
                  <span>
                    <span>Email</span>
                    {parsed.client.email}
                  </span>
                  <span>
                    <span>Coaching</span>
                    {parsed.client.billing === "monthly" ? `Month to month from ${formatDate(parsed.client.start_date)}` : `${formatDate(parsed.client.start_date)} to ${formatDate(parsed.client.end_date)}`}
                  </span>
                </p>
                <div className="c-schedule" style={{ marginTop: 0 }}>
                  <h3>Payment</h3>
                  <ul>
                    {lines.map((l, i) => (
                      <li key={i}>
                        <span>{l.label}</span>
                        <span>{l.due ? formatDate(l.due) : ""}</span>
                        <b>{l.amount !== null ? dollars(l.amount) : ""}</b>
                      </li>
                    ))}
                  </ul>
                </div>
                {!challenge && (<label className="c-check" style={{ marginTop: 18 }}>
                  <input type="checkbox" checked={send} onChange={(e) => setSend(e.target.checked)} />
                  <span>
                    Email them the agreement to sign
                    <small>Untick only for someone who already signed another way. They're added to Clients with no agreement.</small>
                  </span>
                </label>)}
                {result && !result.ok && <p className="notice notice-error" style={{ marginTop: 14 }}>{result.error}</p>}
                <div className="c-lead-actions" style={{ marginTop: 16 }}>
                  <button type="button" className="btn" disabled={pending} onClick={submit}>
                    {challenge ? (pending ? "Sending…" : "Send the forms") : pending ? "Adding…" : send ? "Add client and send agreement" : "Add client"}
                  </button>
                </div>
                {send && (
                  <p className="c-foot">
                    This emails {parsed.client.email} a link to sign{drive ? " and makes their folder in Google Drive under Clients" : ""}. When they sign, you both get the PDF by email{drive ? " and it's saved in their folder" : ""}.
                    {!drive && " Google Drive isn't connected yet, so no folder will be made."}
                  </p>
                )}
              </div>
            </section>

            <section className="c-panel">
              <div className="c-panel-head">
                <h2>The agreement they'll sign</h2>
                <span className="c-panel-meta">Health questions included</span>
              </div>
              <div className="c-panel-body c-agreement">
                <div className="c-agreement-key" style={{ marginTop: 0 }}>
                  <h3 style={{ marginTop: 8 }}>The part that changes: their term and payment</h3>
                  <p>{keyParagraph}</p>
                </div>
                <h3>The full agreement</h3>
                <p>{INTRO}</p>
                <h3>I. Contact information</h3>
                <p className="c-dim">They fill in their name, date of birth, address, phone, email and emergency contact.</p>
                <h3>II. Health questionnaire (PAR-Q)</h3>
                <p className="c-dim">They answer yes or no to these {PARQ_QUESTIONS.length} questions, and explain any yes:</p>
                <ul>
                  {PARQ_QUESTIONS.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
                {agreementSections(termsOf(parsed.client, program), { withParq: true }).map((s) => (
                  <div key={s.id}>
                    <h3>
                      {s.number}. {s.title}
                    </h3>
                    {s.paragraphs.map((p, i) =>
                      p.startsWith("Coaching package and payment") ? (
                        <div key={i} className="c-agreement-key">
                          <p>{p}</p>
                        </div>
                      ) : (
                        <p key={i}>{p}</p>
                      ),
                    )}
                  </div>
                ))}
                <p className="c-dim">They tick each section, type their full name to sign, and the signed PDF is created.</p>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
