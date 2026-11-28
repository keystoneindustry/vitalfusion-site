"use client";

import { useActionState, useState, useTransition } from "react";
import { savePrecallVideoAction, sendPrecallTestAction, type PrecallState } from "./precall-actions";

/** Business tab: the video link for the email sent ~4 hours before each strategy session, plus a test send. */
export default function PrecallForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState<PrecallState, FormData>(savePrecallVideoAction, {});
  const [msg, setMsg] = useState<string | null>(null);
  const [testing, start] = useTransition();
  return (
    <form action={action}>
      {state.saved && <div className="notice notice-good">Saved ✓</div>}
      {state.error && <div className="notice notice-error">{state.error}</div>}
      <div className="field">
        <label htmlFor="precall_video_url">Pre-call video link</label>
        <input id="precall_video_url" name="precall_video_url" type="url" inputMode="url" placeholder="https://youtu.be/…" defaultValue={initial} />
        <span className="hint">YouTube (Unlisted is fine), Vimeo or Loom. YouTube links show the video's picture in the email. Leave empty to turn the email off.</span>
      </div>
      <div className="lead-actions">
        <button className="btn btn-sm" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {initial && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={testing}
            onClick={() =>
              start(async () => {
                const r = await sendPrecallTestAction();
                setMsg(r.message);
              })
            }
          >
            {testing ? "Sending…" : "Send me a test email"}
          </button>
        )}
        {msg && <span className="small muted">{msg}</span>}
      </div>
    </form>
  );
}
