"use client";

import { useState, useTransition } from "react";
import { saveOutcomeAction } from "./portal-actions";

type Props = { uid: string; email: string | null; name: string; start: string; showed: boolean | null; closed: boolean | null };

/** Two taps per call: did they show, and did they become a client. */
export default function OutcomeButtons(p: Props) {
  const [showed, setShowed] = useState(p.showed);
  const [closed, setClosed] = useState(p.closed);
  const [pending, start] = useTransition();
  const save = (s: boolean | null, c: boolean | null) => {
    const nextShowed = c ? true : s;
    const nextClosed = s === false ? false : c;
    setShowed(nextShowed);
    setClosed(nextClosed);
    start(async () => {
      const r = await saveOutcomeAction({ uid: p.uid, email: p.email, name: p.name, start: p.start, showed: nextShowed, closed: nextClosed });
      if (!r.ok) {
        setShowed(p.showed);
        setClosed(p.closed);
      }
    });
  };
  return (
    <span className="c-outcome">
      <button type="button" className="is-yes" aria-pressed={showed === true} disabled={pending} onClick={() => save(showed === true ? null : true, closed)}>
        Showed
      </button>
      <button type="button" className="is-no" aria-pressed={showed === false} disabled={pending} onClick={() => save(showed === false ? null : false, closed)}>
        No-show
      </button>
      <button type="button" className="is-yes" aria-pressed={closed === true} disabled={pending || showed === false} onClick={() => save(showed, closed === true ? null : true)}>
        Became a client
      </button>
    </span>
  );
}
