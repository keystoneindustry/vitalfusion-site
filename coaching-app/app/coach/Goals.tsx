import Link from "next/link";
import { pace } from "@/lib/roster";
import { money } from "@/lib/revenue";
import { Panel } from "./ui";

export type GoalRow = { label: string; value: number; goal: number; money?: boolean };

/** This month against the goals set on the Business tab. The gold mark is where you'd be today if you were exactly on pace. */
export default function Goals({ rows, today }: { rows: GoalRow[]; today: string }) {
  const set = rows.filter((r) => r.goal > 0);
  const show = (r: GoalRow, n: number) => (r.money ? money(Math.round(n)) : String(Math.round(n * 10) / 10));
  const month = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${today}T12:00:00Z`));
  return (
    <Panel title={`${month} goals`} action={{ href: "/coach/business#settings", label: set.length ? "Change" : "Set goals" }}>
      {set.length === 0 ? (
        <p className="c-empty">
          No goals set yet. <Link href="/coach/business#settings">Set a monthly goal</Link> for revenue, new clients or leads and your pace shows up here.
        </p>
      ) : (
        <div className="c-goals">
          {set.map((r) => {
            const p = pace(r.value, r.goal, today);
            const done = r.value >= r.goal;
            return (
              <div key={r.label}>
                <div className="c-goal-top">
                  <b>
                    {show(r, r.value)} <small>of {show(r, r.goal)}</small>
                  </b>
                  <span>{r.label}</span>
                </div>
                <div className={`c-goal-bar${done ? " is-done" : ""}`}>
                  <i style={{ width: `${p.pct}%` }} />
                  {!done && <u style={{ left: `${Math.min(100, (p.expected / r.goal) * 100)}%` }} />}
                </div>
                <span className={`c-goal-note${done ? " is-ahead" : p.onPace ? " is-ahead" : " is-behind"}`}>
                  {done ? "Goal hit" : p.onPace ? `On pace · ${show(r, p.left)} to go` : `Behind pace by ${show(r, p.expected - r.value)} · ${show(r, p.left)} to go`}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
