import { byDay, CAL_BOOKINGS_URL, type CallsResult } from "@/lib/cal";
import { todayIn, addDays } from "@/lib/dates";
import { Panel } from "./ui";

/** Upcoming calls from Cal.com, grouped by day. Shared by Home and Business. */
export default function CallSchedule({ result, limit = 8 }: { result: CallsResult; limit?: number }) {
  const today = todayIn();
  const tomorrow = addDays(today, 1);
  const shown = result.calls.slice(0, limit);
  const days = byDay(shown);
  const more = result.calls.length - shown.length;
  return (
    <Panel title="Upcoming calls" count={result.connected && !result.error ? result.calls.length : undefined} action={{ href: CAL_BOOKINGS_URL, label: "Cal.com", external: true }} flush>
      {!result.connected ? (
        <p className="c-empty" style={{ padding: "4px 18px 12px" }}>Cal.com isn't connected. Open Cal.com for your schedule.</p>
      ) : result.error ? (
        <p className="notice notice-warn" style={{ margin: "4px 18px 12px" }}>Couldn't load your calls from Cal.com just now ({result.error}).</p>
      ) : days.length === 0 ? (
        <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No calls booked.</p>
      ) : (
        <>
          {days.map((d) => (
            <div key={d.day}>
              <p className={`c-day${d.day === today ? " is-today" : ""}`}>{d.day === today ? "Today" : d.day === tomorrow ? "Tomorrow" : d.label}</p>
              <ul className="c-list">
                {d.calls.map((c) => (
                  <li key={c.uid}>
                    <div className="c-row">
                      <span className="c-time">{c.time}</span>
                      <span className="c-row-main">
                        <b>{c.who}</b>
                        <span>{c.title}</span>
                      </span>
                      {c.link && (
                        <a className="btn btn-ghost btn-sm" href={c.link} target="_blank" rel="noopener noreferrer">
                          Join
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {more > 0 && <p className="c-foot" style={{ padding: "0 18px 10px" }}>+ {more} more in Cal.com</p>}
        </>
      )}
    </Panel>
  );
}
