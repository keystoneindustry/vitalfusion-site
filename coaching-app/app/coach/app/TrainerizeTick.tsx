"use client";

import { useState, useTransition } from "react";
import { setInTrainerizeAction } from "../actions";

/** Coach tick: "I've added this client in Trainerize". */
export default function TrainerizeTick({ id, on }: { id: string; on: boolean }) {
  const [value, setValue] = useState(on);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={`tz-tick${value ? " on" : ""}`}
      aria-pressed={value}
      disabled={pending}
      onClick={() => {
        const next = !value;
        setValue(next);
        start(async () => {
          const ok = await setInTrainerizeAction(id, next).then((r) => r.ok).catch(() => false);
          if (!ok) setValue(!next);
        });
      }}
    >
      <span className="tick-box" aria-hidden="true">
        {value ? "✓" : ""}
      </span>
      {value ? "In Trainerize" : "Add to Trainerize"}
    </button>
  );
}
