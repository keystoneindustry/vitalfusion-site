"use client";

import { useState, useTransition } from "react";
import { sendPrecallTestAction } from "./actions";

/** Sends Tyler the strategy session reminder as a test. */
export default function PrecallTest({ enabled }: { enabled: boolean }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!enabled) return null;
  return (
    <p className="small" style={{ margin: "-4px 0 16px" }}>
      <button
        type="button"
        className="btn-link"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await sendPrecallTestAction();
            setMsg(r.message);
          })
        }
      >
        {pending ? "Sending…" : "Send me a test email"}
      </button>
      {msg && <span className="muted"> · {msg}</span>}
    </p>
  );
}
