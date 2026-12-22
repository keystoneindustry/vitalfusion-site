"use client";

import { useState, useTransition } from "react";
import type { ChallengeSettings } from "@/lib/challenge";
import { saveChallengeSettingsAction } from "./actions";

/** Prices that fill in for each new person, and the Commas checkout links Tyler sends himself from their row. */
export default function PriceForm({ settings }: { settings: ChallengeSettings }) {
  const [f, setF] = useState(settings);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const field = (key: keyof ChallengeSettings, label: string, placeholder: string, numeric = false) => (
    <div className="field">
      <label htmlFor={`cs-${key}`}>{label}</label>
      <input id={`cs-${key}`} inputMode={numeric ? "decimal" : "url"} placeholder={placeholder} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} autoComplete="off" />
    </div>
  );
  return (
    <>
      <div className="c-chal-price">
        {field("price", "Paid in full price ($)", "600", true)}
        {field("payUrl", "Paid in full link (Commas)", "https://…")}
      </div>
      <div className="c-chal-price is-plan">
        {field("planTotal", "Payment plan total ($)", "660", true)}
        {field("planPayments", "How many payments", "3", true)}
        {field("planUrl", "Payment plan link (Commas)", "https://…")}
      </div>
      <div className="c-lead-actions">
        <button
          type="button"
          className="btn btn-sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await saveChallengeSettingsAction(f);
              setMsg(r.ok ? "Saved" : r.error);
            })
          }
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {msg && <span className="small muted">{msg}</span>}
      </div>
    </>
  );
}
