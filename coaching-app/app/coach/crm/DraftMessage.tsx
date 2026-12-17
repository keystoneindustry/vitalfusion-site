"use client";

import { useState, useTransition } from "react";
import type { LeadDraft } from "@/lib/lead-draft";
import { draftLeadMessageAction } from "./actions";

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-link"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {}
      }}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

/** "Draft a message": writes Tyler's next DM/text and a short email for this lead, in his voice. He copies and sends it himself. */
export default function DraftMessage({ personKey, email, phone }: { personKey: string; email: string | null; phone: string | null }) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");
  const [draft, setDraft] = useState<LeadDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setError(null);
      const r = await draftLeadMessageAction(personKey, said);
      if (r.ok) setDraft(r.draft);
      else setError(r.error);
    });

  if (!open) {
    return (
      <p style={{ margin: "14px 0 0" }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          Draft a message
        </button>
      </p>
    );
  }
  return (
    <div className="c-draft">
      <h4>Their last message (optional)</h4>
      <textarea rows={2} value={said} onChange={(e) => setSaid(e.target.value)} placeholder="Paste what they last said, and the draft replies to it. Leave empty for an opener or a follow-up." aria-label="Their last message" style={{ minHeight: 60 }} />
      <div className="c-lead-actions" style={{ marginTop: 10 }}>
        <button type="button" className="btn btn-sm" disabled={pending} onClick={run}>
          {pending ? "Writing…" : draft ? "Write another" : "Write it"}
        </button>
        {error && <span className="small" style={{ color: "var(--c-bad)" }}>{error}</span>}
      </div>
      {draft && (
        <>
          <h4>The read</h4>
          <p className="c-read">{draft.read}</p>
          <h4>
            DM or text <Copy text={draft.dm} />
          </h4>
          <p>{draft.dm}</p>
          {phone && (
            <p style={{ marginTop: 8 }}>
              <a className="btn-link" href={`sms:${phone}?&body=${encodeURIComponent(draft.dm)}`}>
                Open in Messages
              </a>
            </p>
          )}
          <h4>
            Email version <Copy text={`${draft.email_subject}\n\n${draft.email_body}`} />
          </h4>
          <p>
            <b>{draft.email_subject}</b>
            {"\n\n"}
            {draft.email_body}
          </p>
          {email && (
            <p style={{ marginTop: 8 }}>
              <a className="btn-link" href={`mailto:${email}?subject=${encodeURIComponent(draft.email_subject)}&body=${encodeURIComponent(draft.email_body)}`}>
                Open in your email app
              </a>
            </p>
          )}
          <h4>Listen for</h4>
          <p className="c-read">{draft.listen_for}</p>
        </>
      )}
    </div>
  );
}
