"use client";

import { useState, useTransition } from "react";
import type { RosterClient } from "@/lib/roster";
import { removeClientAction, saveClientAction } from "./actions";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
const short = (iso: string | null) => (iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`)) : "–");
const STATUS = { active: "Active", ending: "Ending soon", upcoming: "Starting soon", ended: "Finished" } as const;
const STATUS_CLASS = { active: "is-on", ending: "s-contacted", upcoming: "s-new", ended: "is-off" } as const;
const STATE = { paid: "Paid", due: "Due this week", late: "Late", upcoming: "Coming up" } as const;

/** One client: a row on a computer; click to open payments, their plan, and to change their details. */
export default function ClientRow({ c, pdf = false, drive = null }: { c: RosterClient; pdf?: boolean; drive?: string | null }) {
  const [f, setF] = useState({ name: c.name, email: c.email, phone: c.phone ?? "", billing: c.billing as string, start: c.start, weeks: c.weeks ? String(c.weeks) : "12", end: c.billing === "package" ? (c.end ?? "") : "", endedOn: c.billing === "monthly" ? (c.end ?? "") : "", note: c.note ?? "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const set = (patch: Partial<typeof f>) => setF((old) => ({ ...old, ...patch }));
  // Changing the start or the length moves the end date with it; the end date can still be typed over.
  const endFor = (startDate: string, weeks: string) => {
    const n = Number(weeks);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isInteger(n) || n < 1) return "";
    const d = new Date(`${startDate}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n * 7 - 1);
    return d.toISOString().slice(0, 10);
  };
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
          {c.manual && <span className="c-tag is-plain">Added by you</span>}
          <span className={`c-tag ${STATUS_CLASS[c.status]}`}>{STATUS[c.status]}</span>
        </span>
      </summary>
      <div className="c-lead-body">
        <div>
          <h3>Contact</h3>
          <p className="c-contact">
            <span>
              <span>Email</span>
              {c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : "None on file"}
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
          {(pdf || drive) && (
            <p className="c-lead-actions" style={{ margin: "0 0 14px" }}>
              {pdf && (
                <a className="btn btn-ghost btn-sm" href={`/coach/legal/${c.id}/pdf`} target="_blank" rel="noopener noreferrer">
                  Signed agreement (PDF)
                </a>
              )}
              {drive && (
                <a className="btn btn-ghost btn-sm" href={drive} target="_blank" rel="noopener noreferrer">
                  Google Drive folder
                </a>
              )}
            </p>
          )}
          {c.plan && (
            <>
              <h3>Payment plan</h3>
              <ul className="c-history">
                {c.plan.schedule.map((s, i) => (
                  <li key={i} className={`is-${s.state}`}>
                    {s.down ? "Money down: " : ""}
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
          <h3>Details</h3>
          {c.manual && (
            <>
              <div className="field">
                <label htmlFor={`n-${c.id}`}>Full name</label>
                <input id={`n-${c.id}`} value={f.name} onChange={(e) => set({ name: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor={`e-${c.id}`}>Email</label>
                  <input id={`e-${c.id}`} type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`p-${c.id}`}>Phone</label>
                  <input id={`p-${c.id}`} type="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />
                </div>
              </div>
            </>
          )}
          <div className="field">
            <span className="label">Type</span>
            <div className="chips">
              <button type="button" className="chip" aria-pressed={f.billing === "package"} onClick={() => set({ billing: "package", end: f.end || endFor(f.start, f.weeks) })}>
                Package
              </button>
              <button type="button" className="chip" aria-pressed={f.billing === "monthly"} onClick={() => set({ billing: "monthly" })}>
                Monthly
              </button>
            </div>
          </div>
          <div className="grid-2">
            <div className="field">
              <label htmlFor={`s-${c.id}`}>Start date</label>
              <input id={`s-${c.id}`} type="date" value={f.start} onChange={(e) => set({ start: e.target.value, end: f.billing === "package" ? endFor(e.target.value, f.weeks) : f.end })} />
            </div>
            {f.billing === "package" ? (
              <div className="field">
                <label htmlFor={`w-${c.id}`}>Length (weeks)</label>
                <input id={`w-${c.id}`} inputMode="numeric" value={f.weeks} onChange={(e) => set({ weeks: e.target.value, end: endFor(f.start, e.target.value) || f.end })} />
              </div>
            ) : (
              <div className="field">
                <label htmlFor={`x-${c.id}`}>Last day of coaching</label>
                <input id={`x-${c.id}`} type="date" value={f.endedOn} onChange={(e) => set({ endedOn: e.target.value })} />
                <span className="hint">Only when they cancel.</span>
              </div>
            )}
          </div>
          {f.billing === "package" && (
            <div className="field" style={{ maxWidth: 240 }}>
              <label htmlFor={`d-${c.id}`}>End date</label>
              <input id={`d-${c.id}`} type="date" value={f.end} onChange={(e) => set({ end: e.target.value })} />
              <span className="hint">Follows the length. Change it to add or take off days.</span>
            </div>
          )}
          <div className="field">
            <label htmlFor={`t-${c.id}`}>Your notes</label>
            <textarea id={`t-${c.id}`} value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Renewal plans, how they're doing, anything to remember…" />
          </div>
          {!c.manual && <p className="small muted" style={{ margin: "0 0 12px" }}>{c.edited ? "You've changed this client's term here. " : ""}Changes here only affect this list. Their signed agreement stays as it was signed.</p>}
          <div className="c-lead-actions">
            <button
              type="button"
              className="btn btn-sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await saveClientAction({ id: c.id, manual: c.manual, ...f });
                  setMsg(r.ok ? "Saved" : r.error);
                })
              }
            >
              {pending ? "Saving…" : "Save changes"}
            </button>
            {confirm ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const r = await removeClientAction(c.id, c.manual);
                      setMsg(r.ok ? "Removed" : r.error);
                      setConfirm(false);
                    })
                  }
                >
                  Yes, remove {c.name.split(" ")[0]}
                </button>
                <button type="button" className="btn-link muted" onClick={() => setConfirm(false)}>
                  Keep
                </button>
              </>
            ) : (
              <button type="button" className="btn-link muted" disabled={pending} onClick={() => setConfirm(true)}>
                Remove from clients
              </button>
            )}
            {msg && <span className="small muted">{msg}</span>}
          </div>
          {confirm && <p className="small muted" style={{ margin: "8px 0 0" }}>{c.manual ? "This deletes the record you added. It can't be undone." : "They come off this list. Their signed agreement stays in Legal."}</p>}
        </div>
      </div>
    </details>
  );
}
