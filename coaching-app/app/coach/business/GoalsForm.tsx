"use client";

import { useActionState, useState, useTransition } from "react";
import { saveGoalsAction, sendWeeklyTestAction, type GoalsState } from "./portal-actions";

/** Business tab: monthly goals (shown on Home) and the Monday summary email. */
export default function GoalsForm({ revenue, clients, leads, weekly }: { revenue: string; clients: string; leads: string; weekly: boolean }) {
  const [state, action, pending] = useActionState<GoalsState, FormData>(saveGoalsAction, {});
  const [msg, setMsg] = useState<string | null>(null);
  const [testing, start] = useTransition();
  return (
    <form action={action}>
      {state.saved && <div className="notice notice-good">Saved</div>}
      {state.error && <div className="notice notice-error">{state.error}</div>}
      <div className="c-form-3">
        <div className="field">
          <label htmlFor="goal_revenue">Revenue a month ($)</label>
          <input id="goal_revenue" name="goal_revenue" inputMode="numeric" placeholder="10000" defaultValue={revenue} />
        </div>
        <div className="field">
          <label htmlFor="goal_clients">New clients a month</label>
          <input id="goal_clients" name="goal_clients" inputMode="numeric" placeholder="5" defaultValue={clients} />
        </div>
        <div className="field">
          <label htmlFor="goal_leads">New leads a month</label>
          <input id="goal_leads" name="goal_leads" inputMode="numeric" placeholder="150" defaultValue={leads} />
        </div>
      </div>
      <p className="c-foot" style={{ margin: "-4px 0 14px" }}>Leave one empty to skip it. Your pace against each goal shows at the top of Home.</p>
      <label className="c-check">
        <input type="checkbox" name="weekly_email" defaultChecked={weekly} />
        <span>
          Email me a summary every Monday morning
          <small>Last week's revenue, leads, calls, best post, and what needs you this week.</small>
        </span>
      </label>
      <div className="c-lead-actions" style={{ marginTop: 14 }}>
        <button className="btn btn-sm" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={testing}
          onClick={() =>
            start(async () => {
              setMsg(null);
              const r = await sendWeeklyTestAction();
              setMsg(r.message);
            })
          }
        >
          {testing ? "Sending…" : "Send me this week's summary now"}
        </button>
        {msg && <span className="small muted">{msg}</span>}
      </div>
    </form>
  );
}
