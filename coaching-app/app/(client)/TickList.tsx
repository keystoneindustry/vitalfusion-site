"use client";

import { useState, useTransition } from "react";
import { setTickAction } from "./start-actions";

type Item = { key: string; label: string; hint?: string };

/** A checklist the client ticks by hand. Each tap saves straight away; a failed save flips the tick back. */
export default function TickList({ items, ticked, doneMessage }: { items: Item[]; ticked: string[]; doneMessage?: string }) {
  const [on, setOn] = useState<Set<string>>(() => new Set(ticked));
  const [failed, setFailed] = useState(false);
  const [, start] = useTransition();

  function toggle(key: string) {
    const next = new Set(on);
    const value = !next.has(key);
    if (value) next.add(key);
    else next.delete(key);
    setOn(next);
    setFailed(false);
    start(async () => {
      const res = await setTickAction(key, value).catch(() => ({ ok: false }));
      if (!res.ok) {
        setFailed(true);
        setOn((cur) => {
          const back = new Set(cur);
          if (value) back.delete(key);
          else back.add(key);
          return back;
        });
      }
    });
  }

  const all = items.length > 0 && items.every((i) => on.has(i.key));
  return (
    <>
      <ul className="tick-list">
        {items.map((i) => {
          const checked = on.has(i.key);
          return (
            <li key={i.key}>
              <button type="button" className={`tick-row${checked ? " on" : ""}`} aria-pressed={checked} onClick={() => toggle(i.key)}>
                <span className="tick-box" aria-hidden="true">
                  {checked ? "✓" : ""}
                </span>
                <span className="tick-text">
                  {i.label}
                  {i.hint && <small>{i.hint}</small>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {failed && <p className="notice notice-error" style={{ marginTop: 10 }}>That didn't save. Check your connection and tap it again.</p>}
      {all && doneMessage && <p className="notice notice-good" style={{ margin: "10px 0 0" }}>{doneMessage}</p>}
    </>
  );
}
