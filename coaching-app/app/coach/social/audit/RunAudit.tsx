"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runAuditAction } from "./actions";

/** The "run" button. While an audit is being written, it reloads the page's data every few seconds until it's there. */
export default function RunAudit({ running, hasAudit }: { running: boolean; hasAudit: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = running || pending;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => router.refresh(), 6000);
    return () => clearInterval(t);
  }, [running, router]);

  return (
    <span className="c-run">
      {msg && !busy && <span className="small muted">{msg}</span>}
      <button
        type="button"
        className="btn btn-sm"
        disabled={busy}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await runAuditAction();
            if (!r.ok) setMsg(r.message ?? "Couldn't start it.");
            router.refresh();
          })
        }
      >
        {busy ? "Writing your audit… about 2 minutes" : hasAudit ? "Run a fresh audit" : "Run my first audit"}
      </button>
    </span>
  );
}
