import type { HealthRow } from "@/lib/health";
import { Panel } from "./ui";

const LABEL = { ok: "Working", warn: "Check", down: "Not working", off: "Off" } as const;

/** Connections check at the bottom of Home: what the portal depends on, and whether each is working. */
export default function Health({ rows }: { rows: HealthRow[] }) {
  const bad = rows.filter((r) => r.state === "down" || r.state === "warn").length;
  return (
    <Panel title="Connections" id="health" meta={bad ? `${bad} need${bad === 1 ? "s" : ""} a look` : "All working"} flush>
      <ul className="c-list c-health">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="c-row">
              <span className={`c-hdot is-${r.state}`} aria-hidden="true" />
              <span className="c-row-main">
                <b>{r.name}</b>
                <span>
                  {r.detail}
                  {r.fix && r.state !== "ok" ? ` ${r.fix}` : ""}
                </span>
              </span>
              <span className={`c-tag is-plain c-h-${r.state}`}>{LABEL[r.state]}</span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
