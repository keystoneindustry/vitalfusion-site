"use client";

import { useState, useTransition } from "react";
import { STATUSES, type Person } from "@/lib/crm-logic";
import { deleteLeadAction, saveLeadAction } from "./actions";
import DraftMessage from "./DraftMessage";
import type { LeadScore } from "@/lib/lead-score";

function when(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" }).format(new Date(iso));
}

/** One lead: a table row on a computer (a compact row on a phone); click to open their history and your notes. */
export default function LeadCard({ p, reason, today, open = false, score = null }: { p: Person; reason?: string; today?: string; open?: boolean; score?: LeadScore | null }) {
  const [status, setStatus] = useState<string>(p.status);
  const [notes, setNotes] = useState(p.notes ?? "");
  const [followUp, setFollowUp] = useState(p.followUpOn ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save(contacted = false) {
    start(async () => {
      const r = await saveLeadAction({ email: p.email, id: p.crmId, status, notes, followUpOn: followUp, contacted });
      if (r.ok) {
        if (contacted && status === "new") setStatus("contacted");
        setMsg(contacted ? "Marked as contacted today" : "Saved");
      } else setMsg(r.error);
    });
  }

  const insta = p.instagram ? p.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "") : null;
  const latest = p.activities[0];
  const latestLine = reason ?? (latest ? `${latest.label} · ${when(latest.at)}${p.activities.length > 1 ? ` · ${p.activities.length} signups` : ""}` : p.manual ? "Added by hand" : "");
  const dueNow = Boolean(p.followUpOn && today && p.followUpOn <= today);

  return (
    <details className="c-lead" open={open} id={`lead-${p.key.replace(/[^a-z0-9]/gi, "-")}`}>
      <summary>
        <span className="c-lead-name">
          <b>{p.name}</b>
          <span>{latestLine}</span>
        </span>
        <span className="c-lead-col">{latestLine}</span>
        <span className="c-lead-col c-cap">{p.ad?.ad ? `Ad: ${p.ad.ad}` : (p.firstSource ?? (p.manual ? "Added by hand" : "–"))}</span>
        <span className={`c-lead-col${dueNow ? " is-due" : ""}`}>{p.followUpOn ? when(`${p.followUpOn}T12:00:00Z`) : "–"}</span>
        <span className="c-lead-col">{p.lastContactedAt ? when(p.lastContactedAt) : "–"}</span>
        <span className="c-lead-tags">
          {score && score.level !== "cool" && (
            <span className={`c-tag is-plain ${score.level === "hot" ? "is-hot" : "s-contacted"}`} title={score.reasons.join(" · ")}>
              {score.level === "hot" ? "Hot" : "Warm"} {score.score}
            </span>
          )}
          {p.applied && p.status !== "client" && <span className="c-tag is-plain">{p.challenge ? "Challenge" : "Applied"}</span>}
          <span className={`c-tag s-${p.status}`}>{STATUSES.find((s) => s.value === p.status)?.label}</span>
        </span>
      </summary>

      <div className="c-lead-body">
        <div>
          <h3>Contact</h3>
          <p className="c-contact">
            {p.email && (
              <span>
                <span>Email</span>
                <a href={`mailto:${p.email}`}>{p.email}</a>
              </span>
            )}
            {p.phone && (
              <span>
                <span>Text</span>
                <a href={`sms:${p.phone}`}>{p.phone}</a>
              </span>
            )}
            {insta && (
              <span>
                <span>Instagram</span>
                <a href={`https://instagram.com/${insta}`} target="_blank" rel="noopener noreferrer">
                  @{insta}
                </a>
              </span>
            )}
            {p.goal && (
              <span>
                <span>Goal</span>
                {p.goal}
              </span>
            )}
            {p.rating && (
              <span>
                <span>Rating</span>
                {p.rating} (from the calculator)
              </span>
            )}
          </p>
          {p.activities.length > 0 && (
            <>
              <h3>History</h3>
              <ul className="c-history">
                {p.activities.map((a, i) => (
                  <li key={i}>
                    {a.label}
                    {a.detail ? ` (${a.detail})` : ""}
                    <small>
                      {when(a.at)}
                      {a.source ? ` · from ${a.source}` : ""}
                    </small>
                  </li>
                ))}
              </ul>
            </>
          )}
          {score && (
            <>
              <h3 style={{ marginTop: 14 }}>Lead score: {score.score} of 100</h3>
              <p className="small muted" style={{ margin: 0 }}>{score.reasons.length ? score.reasons.join(" · ") : "Nothing to go on yet."}</p>
            </>
          )}
          {p.autoClient && <p className="small muted" style={{ margin: "8px 0 0" }}>Marked Client automatically because they signed an agreement.</p>}
        </div>

        <div>
          <h3>Your notes</h3>
        <div className="grid-2">
          <div className="field">
            <label htmlFor={`st-${p.key}`}>Status</label>
            <select id={`st-${p.key}`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`fu-${p.key}`}>Follow up on</label>
            <input id={`fu-${p.key}`} type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor={`no-${p.key}`}>Notes</label>
          <textarea id={`no-${p.key}`} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What you talked about, what they said, next step…" />
        </div>
        <div className="c-lead-actions">
          <button type="button" className="btn btn-sm" disabled={pending} onClick={() => save(false)}>
            {pending ? "Saving…" : "Save"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => save(true)}>
            I reached out today
          </button>
          {p.manual && p.crmId && (
            <button
              type="button"
              className="btn-link muted"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await deleteLeadAction(p.crmId!);
                  setMsg(r.ok ? "Removed" : r.error);
                })
              }
            >
              Remove
            </button>
          )}
          {msg && <span className="small muted">{msg}</span>}
        </div>
        <DraftMessage personKey={p.key} email={p.email} phone={p.phone} />
        </div>
      </div>
    </details>
  );
}
