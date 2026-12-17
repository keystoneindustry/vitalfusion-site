"use client";

import { useActionState, useState } from "react";
import { addClientAction } from "./actions";

/** Add a client by hand: someone you coach who didn't sign their agreement through the Legal tab. */
export default function AddClient({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addClientAction, {});
  const [billing, setBilling] = useState<"package" | "monthly">("package");
  return (
    <details className="c-add" open={Boolean(state.error)}>
      <summary className="btn btn-sm">+ Add a client</summary>
      <form action={action} key={state.added ?? "form"} className="c-add-form">
        {state.added && <div className="notice notice-good">Added {state.added}</div>}
        {state.error && <div className="notice notice-error">{state.error}</div>}
        <div className="c-form-3">
          <div className="field">
            <label htmlFor="ac-name">Full name</label>
            <input id="ac-name" name="name" required autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="ac-email">Email</label>
            <input id="ac-email" name="email" type="email" autoComplete="off" />
            <span className="hint">The one they pay with, so payments match.</span>
          </div>
          <div className="field">
            <label htmlFor="ac-phone">Phone (optional)</label>
            <input id="ac-phone" name="phone" type="tel" autoComplete="off" />
          </div>
        </div>
        <div className="field">
          <span className="label">What did they buy?</span>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={billing === "package"} onClick={() => setBilling("package")}>
              Package (set length)
            </button>
            <button type="button" className="chip" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
              Monthly
            </button>
          </div>
          <input type="hidden" name="billing" value={billing} />
        </div>
        <div className="c-form-3">
          <div className="field">
            <label htmlFor="ac-start">Start date</label>
            <input id="ac-start" name="start" type="date" defaultValue={today} required />
          </div>
          {billing === "package" && (
            <div className="field">
              <label htmlFor="ac-weeks">Length (weeks)</label>
              <input id="ac-weeks" name="weeks" inputMode="numeric" defaultValue="12" />
            </div>
          )}
        </div>
        {billing === "package" && (
          <details className="c-sub">
            <summary>On a payment plan?</summary>
            <div className="c-form-3">
              <div className="field">
                <label htmlFor="ac-total">Total ($)</label>
                <input id="ac-total" name="plan_total" inputMode="decimal" placeholder="2400" />
              </div>
              <div className="field">
                <label htmlFor="ac-pay">Number of payments</label>
                <input id="ac-pay" name="plan_payments" inputMode="numeric" placeholder="4" />
              </div>
              <div className="field">
                <label htmlFor="ac-due">First payment due</label>
                <input id="ac-due" name="plan_first_due" type="date" />
              </div>
            </div>
          </details>
        )}
        <div className="field">
          <label htmlFor="ac-note">Notes (optional)</label>
          <textarea id="ac-note" name="note" rows={2} />
        </div>
        <button className="btn btn-sm" type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add client"}
        </button>
      </form>
    </details>
  );
}
