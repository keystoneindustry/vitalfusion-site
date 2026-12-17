"use client";

import { useActionState } from "react";
import { saveHandlesAction } from "./actions";

/** The Instagram accounts to watch, one per line. */
export default function HandlesForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(saveHandlesAction, {});
  return (
    <form action={action}>
      {state.saved && <div className="notice notice-good">{state.saved}</div>}
      {state.error && <div className="notice notice-error">{state.error}</div>}
      <div className="field">
        <label htmlFor="handles">Instagram accounts to watch</label>
        <textarea id="handles" name="handles" rows={5} defaultValue={initial} placeholder={"@username\n@another.coach"} />
        <span className="hint">Up to 10, one per line. Coaches whose content your ideal client also watches work best.</span>
      </div>
      <button className="btn btn-sm" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
