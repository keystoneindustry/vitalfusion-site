"use client";

import { useState, useTransition } from "react";
import type { RosterClient } from "@/lib/roster";
import { saveClientNoteAction } from "./actions";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
const short = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`)) : "–");
const STATUS = { active: "Active", ending: "Ending soon", upcoming: "Starting soon", ended: "Finished" } as const;
const STATUS_CLASS = { active: "is-on", ending: "s-contacted", upcoming: "s-new", ended: "is-off" } as const;
const STATE = { paid: "Paid", due: "Due this week", late: "Late", upcoming: "Coming up" } as const;

/** One client: a row on a computer; click to open payments, their plan and your notes. */
export default function ClientRow({ c }: { c: RosterClient }) {
  const [note, setNote] = useState(c.note ?? "");
  const [ended, setEnded] = useState(c.billing === "monthly" ? (c.end ?? "") : "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const money = c.plan ? `${usd(c.paid)} of ${usd(c.plan.total)}` : usd(c.paid);
  const flag = c.plan && c.plan.behind > 0 ? `${usd(c.plan.behind)} late` : c.paymentLate ? "No payment in 35+ days" : c.plan?.next?.state === "due" ? `${usd(c.plan.next.amount)} due ${short(c.plan.next.due)}` : null;

  return (
    <details className="c-lead c-client">
      <summary>
        <span className="c-lead-name">
          <b>{c.name}</b>
          <span>
            {c.progress} · {money} paid
          </span>
        </span>
        <span className="c-lead-col">{c.billing === "monthly" ? "Monthly" : "Package"}</span>
        <span className="c-lead-col">{c.progress}</span>
        <span className={`c-lead-col${c.status === "ending" ? " is-due" : ""}`}>{c.end ? `${short(c.end)}${c.daysLeft !== null && c.daysLeft >= 0 && c.daysLeft <= 30 ? ` · ${c.daysLeft}d` : ""}` : "Ongoing"}</span>
        <span className="c-lead-col">{money}</span>
        <span className="c-lead-tags">
          {flag && <span className="c-tag is-plain is-hot">{flag}</span>}
          <span className={`c-tag ${STATUS_CLASS[c.status]}`}>{STATUS[c.status]}</span>
        </span>
      </summary>
      <div className="c-lead-body">
        <div>
          <h3>Contact</h3>
          <p className="c-contact">
            <span>
              <span>Email</span>
              <a href={`mailto:${c.email}`}>{c.email}</a>
            </span>
            {c.phone && (
              <span>
                <span>Text</span>
                <a href={`sms:${c.phone}`}>{c.phone}</a>
              </span>
            )}
            <span>
              <span>Started</span>
              {short(c.start)}
            </span>
            <span>
              <span>{c.billing === "monthly" ? "Ended" : "Ends"}</span>
              {c.end ? short(c.end) : "Ongoing (monthly)"}
            </span>
          </p>
          {c.plan && (
            <>
              <h3>Payment plan</h3>
              <ul className="c-history">
                {c.plan.schedule.map((s, i) => (
                  <li key={i} className={`is-${s.state}`}>
                    {usd(s.amount)} due {short(s.due)}
                    <small>{STATE[s.state]}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3>Payments found</h3>
          {c.payments.length === 0 ? (
            <p className="small muted" style={{ margin: 0 }}>None matched to this name or email in Stripe or Commas.</p>
          ) : (
            <ul className="c-history">
              {c.payments.map((p) => (
                <li key={p.id} className="is-paid">
                  {usd(p.amount)} · {p.what}
                  <small>
                    {short(new Date(p.created * 1000).toISOString())} · {p.source === "commas" ? "Commas" : "Stripe"}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3>Your notes</h3>
          <div className="field">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Renewal plans, how they're doing, anything to remember…" aria-label={`Notes on ${c.name}`} />
          </div>
          {c.billing === "monthly" && (
            <div className="field" style={{ maxWidth: 220 }}>
              <label htmlFor={`end-${c.id}`}>Last day of coaching</label>
              <input id={`end-${c.id}`} type="date" value={ended} onChange={(e) => setEnded(e.target.value)} />
              <span className="hint">Only when they cancel. Leave empty while they're a client.</span>
            </div>
          )}
          <div className="c-lead-actions">
            <button
              type="button"
              className="btn btn-sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await saveClientNoteAction({ id: c.id, endedOn: ended, note });
                  setMsg(r.ok ? "Saved" : (r.error ?? "Couldn't save."));
                })
              }
            >
              {pending ? "Saving…" : "Save"}
            </button>
            {msg && <span className="small muted">{msg}</span>}
          </div>
        </div>
      </div>
    </details>
  );
}
