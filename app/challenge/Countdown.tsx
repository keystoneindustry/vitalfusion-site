"use client";

import { useEffect, useState } from "react";

/** Days, hours, minutes and seconds to day 1. Blank until the browser takes over, so the server and phone never disagree. */
export default function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Date.parse(to) - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  if (left === 0) return null;
  const s = left === null ? null : Math.floor(left / 1000);
  const parts: [string, number | null][] = [
    ["days", s === null ? null : Math.floor(s / 86400)],
    ["hours", s === null ? null : Math.floor(s / 3600) % 24],
    ["min", s === null ? null : Math.floor(s / 60) % 60],
    ["sec", s === null ? null : s % 60],
  ];
  return (
    <div className="ch-count" role="timer" aria-live="off" aria-label="Time until day 1">
      {parts.map(([label, n]) => (
        <div key={label}><b>{n === null ? "--" : String(n).padStart(2, "0")}</b><span>{label}</span></div>
      ))}
    </div>
  );
}
