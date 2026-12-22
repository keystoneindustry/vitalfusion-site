"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { dayNinety, formsText, payText, smsLink, whereLabel, type ChallengeClient, type Tick } from "@/lib/challenge";
import LegalRowActions from "../legal/LegalRow";
import { checkinAction, makeFolderAction, removeChallengeAction, saveChallengeAction, tickAction } from "./actions";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);
const short = (iso: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));
const STAGE = { forms: "Forms sent", setup: "Setting up", ready: "Ready to start", running: "In the challenge", finished: "Finished" } as const;
const STAGE_CLASS = { forms: "s-contacted", setup: "s-new", ready: "is-on", running: "is-on", finished: "is-off" } as const;
const MONEY_CLASS = { paid: "is-good", part: "", none: "is-due", late: "is-bad" } as const;
const STATE = { paid: "Paid", due: "Due this week", late: "Late", upcoming: "Coming up" } as const;

/** One challenge client: progress at a glance; open it for setup, money, health answers, check-ins and dates. */
export default function ChallengeRow({ c, link, payLink, driveOn }: { c: ChallengeClient; link: string; /** Commas checkout for how they pay, "" when none is saved. */ payLink: string; driveOn: boolean }) {
  const [f, setF] = useState({ start: c.start, group: c.group ?? "", note: c.note ?? "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [folderMsg, setFolderMsg] = useState<string | null>(null);
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDetailsElement>(null);
  // "Needs you" and Home link straight to a person: open their row when they do.
  useEffect(() => {
    const show = () => {
      if (box.current && location.hash === `#c-${c.id}`) {
        box.current.open = true;
        box.current.scrollIntoView({ block: "start" });
      }
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [c.id]);
  const signed = c.stage !== "forms";
  const done = c.steps.filter((s) => s.done).length;

  const run = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, good: string | null = null) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? good : r.error);
    });
  const copyPay = () =>
    navigator.clipboard.writeText(payLink).then(
      () => setPayMsg("Copied"),
      () => setPayMsg(payLink),
    );
  const tick = (key: Tick, on: boolean) => run(() => tickAction(c.id, key, on));

  return (
    <details ref={box} className="c-lead c-chal" id={`c-${c.id}`}>
      <summary>
        <span className="c-lead-name">
          <b>{c.name}</b>
          <span>
            {done}/5 · {c.money.label} · {whereLabel(c)}
          </span>
        </span>
        <span className="c-lead-col">
          <span className="c-pips" role="img" aria-label={`${done} of 5 setup steps done`}>
            {c.steps.map((s) => (
              <i key={s.key} className={s.done ? "on" : ""} title={`${s.label}: ${s.done ? "done" : "not yet"}`} />
            ))}
          </span>
        </span>
        <span className={`c-lead-col ${MONEY_CLASS[c.money.state]}`}>{c.money.label}</span>
        <span className="c-lead-col">{whereLabel(c)}</span>
        <span className="c-lead-tags">
          {c.under18 && <span className="c-tag is-plain is-hot">Under 18</span>}
          {c.health && !c.health.ok && <span className="c-tag is-plain is-hot">Health: yes</span>}
          <span className={`c-tag ${STAGE_CLASS[c.stage]}`}>{STAGE[c.stage]}</span>
        </span>
      </summary>
      <div className="c-lead-body">
        <div>
          <h3>Setup</h3>
          <ul className="c-steplist">
            <li className={signed ? "on" : ""}>
              <span className="c-box" aria-hidden="true" />
              <span>
                Health questions and agreement signed
                <small>{signed ? `Signed ${short(c.signedAt ?? "")}` : `${c.openedAt ? "Opened, not signed yet" : "Not opened yet"} · sent ${short(c.sentAt)} to ${c.email}`}</small>
              </span>
            </li>
            <li className={c.money.started ? "on" : ""}>
              <span className="c-box" aria-hidden="true" />
              <span>
                {c.schedule ? "First payment made" : "Paid"} ({c.payHow})
                <small>
                  {c.money.label}
                  {c.payments.length > 0 ? `. Found in ${[...new Set(c.payments.map((p) => (p.source === "commas" ? "Commas" : "Stripe")))].join(" and ")}` : ". Fills in by itself when they pay with this email or name"}
                </small>
              </span>
            </li>
            {(
              [
                ["in_trainerize", "Added to Trainerize, onboarding form sent"],
                ["form_done", "Onboarding form is in"],
                ["plan_live", "Plan is live in Trainerize"],
              ] as const
            ).map(([key, label]) => {
              const on = c.steps.find((s) => s.key === key)!.done;
              return (
                <li key={key} className={on ? "on" : ""}>
                  <label>
                    <input type="checkbox" checked={on} disabled={pending} onChange={(e) => tick(key, e.target.checked)} />
                    <span>{label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {(!c.money.started || c.paidByHand) && (
            <label className="c-check" style={{ margin: "0 0 16px" }}>
              <input type="checkbox" checked={c.paidByHand} disabled={pending} onChange={(e) => tick("paid_by_hand", e.target.checked)} />
              <span>
                They paid another way
                <small>Use this if they paid under a different name and email.</small>
              </span>
            </label>
          )}

          {!signed && (
            <div className="c-chal-send">
              {c.phone && (
                <a className="btn btn-sm" href={smsLink(c.phone, formsText(c.first, link))}>
                  Text them the link
                </a>
              )}
              <LegalRowActions id={c.id} signed={false} link={link} name={c.name} />
            </div>
          )}

          {!c.money.started && payLink && (
            <div className="c-chal-send">
              {c.phone && (
                <a className="btn btn-ghost btn-sm" href={smsLink(c.phone, payText(c.first, payLink))}>
                  Text payment link
                </a>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={copyPay}>
                Copy payment link
              </button>
              {payMsg && <span className="small muted">{payMsg}</span>}
            </div>
          )}

          {c.health && (
            <div className={`c-health-note${c.health.ok ? " is-ok" : ""}`}>
              <h3>Answered yes to</h3>
              <ul>
                {c.health.yes.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <p>
                <b>What they wrote:</b> {c.health.explanation || "Nothing"}
              </p>
              <label className="c-check">
                <input type="checkbox" checked={c.health.ok} disabled={pending} onChange={(e) => tick("health_ok", e.target.checked)} />
                <span>I've read this and they're okay to start</span>
              </label>
            </div>
          )}
          {signed && !c.health && <p className="small muted" style={{ margin: "0 0 14px" }}>Answered no to every health question.</p>}

          {c.schedule && (
            <>
              <h3>Payment plan</h3>
              <ul className="c-history">
                {c.schedule.map((s, i) => (
                  <li key={i} className={`is-${s.state}`}>
                    {s.down ? "Money down: " : ""}
                    {usd(s.amount)} due {short(s.due)}
                    <small>{STATE[s.state]}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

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
                <a href={`sms:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>
              </span>
            )}
          </p>
          {(c.pdf || c.driveUrl || driveOn) && (
            <p className="c-lead-actions" style={{ margin: "0 0 16px" }}>
              {c.pdf && (
                <a className="btn btn-ghost btn-sm" href={`/coach/legal/${c.id}/pdf`} target="_blank" rel="noopener noreferrer">
                  Signed forms (PDF)
                </a>
              )}
              {c.driveUrl ? (
                <a className="btn btn-ghost btn-sm" href={c.driveUrl} target="_blank" rel="noopener noreferrer">
                  Drive folder
                </a>
              ) : (
                driveOn && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => { const r = await makeFolderAction(c.id); setFolderMsg(r.ok ? null : r.error); })}>
                    Make their Drive folder
                  </button>
                )
              )}
              {folderMsg && <span className="small muted">{folderMsg}</span>}
            </p>
          )}

          {signed && (
            <>
              <h3>Weekly check-ins</h3>
              <div className="c-weeks" role="group" aria-label="Weekly check-ins">
                {Array.from({ length: 13 }, (_, i) => i + 1).map((w) => {
                  const v = c.checkins[w] ?? null;
                  return (
                    <button key={w} type="button" className={`${v ?? ""}${c.week === w ? " now" : ""}`} disabled={pending} aria-label={`Week ${w}: ${v ?? "not marked"}`} onClick={() => run(() => checkinAction(c.id, w, v === null ? "done" : v === "done" ? "missed" : null))}>
                      {w}
                    </button>
                  );
                })}
              </div>
              <p className="small muted" style={{ margin: "6px 0 16px" }}>Tap once for done, twice for missed.</p>
            </>
          )}

          <div className="grid-2">
            <div className="field">
              <label htmlFor={`cs-${c.id}`}>Day 1</label>
              <input id={`cs-${c.id}`} type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
              {/^\d{4}-\d{2}-\d{2}$/.test(f.start) && <span className="hint">Day 90 is {short(dayNinety(f.start))}</span>}
            </div>
            <div className="field">
              <span className="label">Check-in day</span>
              <div className="chips">
                {(
                  [
                    ["A", "Sunday"],
                    ["B", "Wednesday"],
                  ] as const
                ).map(([v, label]) => (
                  <button key={v} type="button" className="chip" aria-pressed={f.group === v} onClick={() => setF({ ...f, group: f.group === v ? "" : v })}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {f.start !== c.start && <p className="small muted" style={{ margin: "0 0 12px" }}>{signed ? "They already signed with the old date, so this only changes your list. Email them the new dates so it's in writing." : "This also changes the dates on the agreement they're about to sign."}</p>}
          <div className="field">
            <label htmlFor={`cn-${c.id}`}>Your notes</label>
            <textarea id={`cn-${c.id}`} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="What they want from the 90 days, injuries, trips…" />
          </div>
          <div className="c-lead-actions">
            <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => saveChallengeAction({ id: c.id, ...f }), "Saved")}>
              {pending ? "Saving…" : "Save"}
            </button>
            {signed &&
              (confirm ? (
                <>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => removeChallengeAction(c.id))}>
                    Yes, remove {c.first}
                  </button>
                  <button type="button" className="btn-link muted" onClick={() => setConfirm(false)}>
                    Keep
                  </button>
                </>
              ) : (
                <button type="button" className="btn-link muted" onClick={() => setConfirm(true)}>
                  Remove from the challenge
                </button>
              ))}
            {msg && <span className="small muted">{msg}</span>}
          </div>
          {confirm && <p className="small muted" style={{ margin: "8px 0 0" }}>They come off this list. Their signed forms are kept.</p>}

          <h3 style={{ marginTop: 20 }}>Key dates</h3>
          <ul className="c-dates">
            {c.checkpoints.map((p) => (
              <li key={p.label}>
                <span>{p.label}</span>
                <b>{short(p.date)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
