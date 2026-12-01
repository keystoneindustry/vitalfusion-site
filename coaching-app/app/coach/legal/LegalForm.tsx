"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { endDateFromWeeks, formatDate, isIsoDate } from "@/lib/dates";
import type { LegalFormState } from "./actions";
import { dollars, planSchedule } from "@/lib/agreement";

const WEEK_PRESETS = [4, 8, 12, 16, 20, 24];

/** Who to send the agreement to and what they bought. The dates go straight into the agreement's payment section. */
export default function LegalForm({ action, today }: { action: (prev: LegalFormState, form: FormData) => Promise<LegalFormState>; today: string }) {
  const [state, formAction, pending] = useActionState<LegalFormState, FormData>(action, {});
  const [billing, setBilling] = useState<"package" | "monthly">("package");
  const [weeks, setWeeks] = useState("12");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState("");
  const [endTouched, setEndTouched] = useState(false);
  const [payment, setPayment] = useState<"full" | "plan">("full");
  const [planTotal, setPlanTotal] = useState("");
  const [planPayments, setPlanPayments] = useState("3");
  const [planFirstDue, setPlanFirstDue] = useState(today);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.sentTo) formRef.current?.reset();
  }, [state]);

  const weeksNum = Number(weeks);
  const autoEnd = isIsoDate(start) && Number.isInteger(weeksNum) && weeksNum > 0 ? endDateFromWeeks(start, weeksNum) : "";
  const endValue = endTouched ? end : autoEnd;
  const fe = state.fieldErrors || {};
  const totalNum = Number(planTotal.replace(/[$,\s]/g, ""));
  const paymentsNum = Number(planPayments);
  const schedule =
    payment === "plan" && totalNum >= 1 && Number.isInteger(paymentsNum) && paymentsNum >= 2 && paymentsNum <= 36 && isIsoDate(planFirstDue)
      ? planSchedule({ total: Math.round(totalNum * 100) / 100, payments: paymentsNum, firstDue: planFirstDue })
      : null;

  return (
    <form action={formAction} ref={formRef}>
      {state.sentTo && <div className="notice notice-good">Sent to {state.sentTo} ✓ You'll get the signed PDF by email.</div>}
      {state.error && <div className="notice notice-error">{state.error}</div>}

      <div className="field">
        <label htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" autoComplete="off" required />
        {fe.fullName && <p className="err">{fe.fullName}</p>}
      </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" inputMode="email" autoCapitalize="none" autoComplete="off" required />
          {fe.email && <p className="err">{fe.email}</p>}
        </div>
        <div className="field">
          <label htmlFor="phone">
            Phone <span className="muted">(optional)</span>
          </label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="off" />
          {fe.phone && <p className="err">{fe.phone}</p>}
        </div>

      <div className="field">
        <span className="label">What did they buy?</span>
        <input type="hidden" name="billing" value={billing} />
        <div className="chips">
          <button type="button" className="chip" aria-pressed={billing === "package"} onClick={() => setBilling("package")}>
            Package (set length)
          </button>
          <button type="button" className="chip" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
            Monthly (cancel anytime)
          </button>
        </div>
      </div>

      {billing === "package" && (
        <div className="field">
          <label htmlFor="coachingWeeks">Length of coaching (weeks)</label>
          <input id="coachingWeeks" name="coachingWeeks" type="number" inputMode="numeric" min={1} max={260} required value={weeks} onChange={(e) => setWeeks(e.target.value)} />
          <div className="chips">
            {WEEK_PRESETS.map((w) => (
              <button key={w} type="button" className="chip" aria-pressed={weeks === String(w)} onClick={() => setWeeks(String(w))}>
                {w} weeks
              </button>
            ))}
          </div>
          {fe.coachingWeeks && <p className="err">{fe.coachingWeeks}</p>}
        </div>
      )}

      <div className="grid-2">
        <div className="field">
          <label htmlFor="startDate">Start date</label>
          <input id="startDate" name="startDate" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
          {fe.startDate && <p className="err">{fe.startDate}</p>}
        </div>
        {billing === "package" && (
          <div className="field">
            <label htmlFor="endDate">End date</label>
            <input
              id="endDate"
              name="endDate"
              type="date"
              required
              value={endValue}
              onChange={(e) => {
                setEndTouched(true);
                setEnd(e.target.value);
              }}
            />
            {fe.endDate && <p className="err">{fe.endDate}</p>}
          </div>
        )}
      </div>
      <p className="muted small" style={{ margin: "-4px 0 14px" }}>
        {billing === "monthly"
          ? "Their agreement will say month-to-month, cancel anytime by email, no refunds once paid."
          : endTouched && autoEnd && endValue !== autoEnd
            ? (
              <>
                End date set by hand.{" "}
                <button type="button" className="btn-link" onClick={() => setEndTouched(false)}>
                  Use {formatDate(autoEnd)} instead
                </button>
              </>
            )
            : autoEnd
              ? `Ends ${formatDate(autoEnd)}. These dates go into their agreement.`
              : "Pick a start date and length to fill in the end date."}
      </p>

      {billing === "package" && (
        <div className="field">
          <span className="label">How are they paying?</span>
          <input type="hidden" name="payment" value={payment} />
          <div className="chips">
            <button type="button" className="chip" aria-pressed={payment === "full"} onClick={() => setPayment("full")}>
              Paid in full
            </button>
            <button type="button" className="chip" aria-pressed={payment === "plan"} onClick={() => setPayment("plan")}>
              Payment plan (monthly)
            </button>
          </div>
        </div>
      )}

      {billing === "package" && payment === "plan" && (
        <div className="plan-box">
          <div className="grid-2">
            <div className="field">
              <label htmlFor="planTotal">Total they owe ($)</label>
              <input id="planTotal" name="planTotal" inputMode="decimal" required placeholder="1200" value={planTotal} onChange={(e) => setPlanTotal(e.target.value.replace(/[^\d.,$]/g, ""))} />
              {fe.planTotal && <p className="err">{fe.planTotal}</p>}
            </div>
            <div className="field">
              <label htmlFor="planPayments">Number of monthly payments</label>
              <input id="planPayments" name="planPayments" type="number" inputMode="numeric" min={2} max={36} required value={planPayments} onChange={(e) => setPlanPayments(e.target.value)} />
              {fe.planPayments && <p className="err">{fe.planPayments}</p>}
            </div>
          </div>
          <div className="field">
            <label htmlFor="planFirstDue">First payment due</label>
            <input id="planFirstDue" name="planFirstDue" type="date" required value={planFirstDue} onChange={(e) => setPlanFirstDue(e.target.value)} />
            {fe.planFirstDue && <p className="err">{fe.planFirstDue}</p>}
          </div>
          {schedule && (
            <div className="plan-schedule">
              <p className="small" style={{ margin: "0 0 6px" }}>
                <b>
                  {schedule.every((s) => s.amount === schedule[0].amount)
                    ? `${schedule.length} payments of ${dollars(schedule[0].amount)}`
                    : `${schedule.length} payments`}
                </b>{" "}
                · no interest
              </p>
              <ol>
                {schedule.map((s, i) => (
                  <li key={i}>
                    {formatDate(s.due)}: {dollars(s.amount)}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {paymentsNum > 4 && (
            <p className="notice notice-warn" style={{ marginBottom: 0 }}>
              More than 4 payments: federal Truth in Lending disclosure rules can apply once you offer plans like this more than 25 times a year.
              Up to 4 payments avoids that.
            </p>
          )}
          <p className="small muted" style={{ margin: "10px 0 0" }}>
            The agreement lists each payment and says: no interest or late fees, they authorize the charges, they can pay it off early, the full
            total is owed even if they stop, coaching can pause if a payment is 7 days late, and the rest is due if one is 30 days late.
          </p>
        </div>
      )}

      <label className="row" style={{ alignItems: "flex-start", fontSize: 15, color: "var(--text-2)", margin: "0 0 16px", gap: 10 }}>
        <input type="checkbox" name="skipParq" style={{ width: 22, height: 22, flex: "0 0 auto", appearance: "auto", marginTop: 2 }} />
        <span>
          Leave out the health questions (PAR-Q)
          <br />
          <span className="muted small">They're included unless you tick this. Tick it if they already answer these in your other coaching app.</span>
        </span>
      </label>

      <button className="btn btn-wide" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send agreement to sign"}
      </button>
    </form>
  );
}
