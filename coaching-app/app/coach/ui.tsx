import Link from "next/link";
import type { ReactNode } from "react";

/** Shared building blocks for the coach portal (styles in coach.css). No hooks, so pages can stay server-rendered. */

export function PageHead({ title, sub, kicker, children }: { title: string; sub?: ReactNode; kicker?: string; children?: ReactNode }) {
  return (
    <header className="c-head">
      <div>
        {kicker && <p className="c-kicker">{kicker}</p>}
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="c-head-actions">{children}</div>}
    </header>
  );
}

export function Stats({ cols = 4, children }: { cols?: number; children: ReactNode }) {
  return (
    <div className="c-stats" style={{ ["--cols" as string]: cols }}>
      {children}
    </div>
  );
}

export function Stat({ label, value, note, tone, warn, href }: { label: string; value: ReactNode; note?: ReactNode; tone?: "up" | "down"; warn?: boolean; href?: string }) {
  const inner = (
    <>
      <span className="c-stat-label">{label}</span>
      <span className="c-stat-value">{value}</span>
      {note && <span className={`c-stat-note${tone ? ` c-${tone}` : ""}`}>{note}</span>}
    </>
  );
  const cls = `c-stat${warn ? " is-warn" : ""}`;
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Panel({ title, count, action, meta, flush, foot, id, children }: { title: string; count?: number; action?: { href: string; label: string; external?: boolean }; meta?: ReactNode; flush?: boolean; foot?: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section className="c-panel" id={id}>
      <div className="c-panel-head">
        <h2>
          {title}
          {typeof count === "number" && <span className="c-count">{count}</span>}
        </h2>
        {action ? (
          action.external ? (
            <a href={action.href} target="_blank" rel="noopener noreferrer">
              {action.label} ↗
            </a>
          ) : (
            <Link href={action.href}>{action.label} →</Link>
          )
        ) : meta ? (
          <span className="c-panel-meta">{meta}</span>
        ) : null}
      </div>
      <div className={`c-panel-body${flush ? " is-flush" : ""}`}>
        {children}
        {foot && <p className="c-foot">{foot}</p>}
      </div>
    </section>
  );
}

export type Bar = { label: string; value: number; show: string; b?: number };

/** Upright bars. `b` is an optional second part stacked on top (gold), e.g. Commas on top of Stripe. */
export function Bars({ data, height }: { data: Bar[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value + (d.b ?? 0)));
  return (
    <div className="c-bars" style={height ? { height } : undefined} role="img" aria-label={data.map((d) => `${d.label}: ${d.show}`).join(", ")}>
      {data.map((d, i) => (
        <div key={d.label} className={`c-bar${i === data.length - 1 ? " is-now" : ""}`}>
          <span className="c-bar-val">{d.show}</span>
          <span className="c-bar-track">
            {(d.b ?? 0) > 0 && <span className="c-bar-fill is-b" style={{ height: `${((d.b ?? 0) / max) * 100}%` }} />}
            {d.value > 0 && <span className="c-bar-fill" style={{ height: `${(d.value / max) * 100}%` }} />}
          </span>
          <span className="c-bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** A number with a thin bar behind it, for comparing rows in a table. */
export function Meter({ value, max, show }: { value: number; max: number; show?: string }) {
  return (
    <span className="c-meter">
      <i>
        <u style={{ width: `${max > 0 ? Math.max(2, (value / max) * 100) : 0}%` }} />
      </i>
      <b>{show ?? value.toLocaleString("en-US")}</b>
    </span>
  );
}

export type FunnelStep = { label: string; value: number; note?: string };

/** Horizontal funnel: every step is sized against the first one; the last step is gold. */
export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const top = Math.max(1, steps[0]?.value ?? 0);
  return (
    <div className="c-funnel">
      {steps.map((s, i) => (
        <div className="c-funnel-row" key={s.label}>
          <span className="c-funnel-label">{s.label}</span>
          <span className="c-funnel-track">
            <span className={`c-funnel-fill${s.value === 0 ? " is-zero" : i === steps.length - 1 ? " is-last" : ""}`} style={{ width: `${s.value === 0 ? 0 : Math.max(9, (s.value / top) * 100)}%` }}>
              {s.value > 0 ? s.value.toLocaleString("en-US") : ""}
            </span>
          </span>
          <span className="c-funnel-note">{s.value === 0 ? "0" : (s.note ?? "")}</span>
        </div>
      ))}
    </div>
  );
}

export function pct(a: number, b: number): string {
  return b ? `${Math.round((a / b) * 100)}%` : "–";
}

export function LineChart({ points, label }: { points: { x: string; y: number }[]; label: string }) {
  const W = 760;
  const H = 230;
  const pad = { l: 52, r: 16, t: 14, b: 26 };
  const vals = points.map((p) => p.y);
  const span = Math.max(4, Math.max(...vals) - Math.min(...vals));
  const lo = Math.floor(Math.min(...vals) - span * 0.15);
  const hi = Math.ceil(Math.max(...vals) + span * 0.15);
  const x = (i: number) => pad.l + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  const ticks = [hi, Math.round((hi + lo) / 2), lo];
  const marks = points.length > 4 ? [0, Math.round(last / 3), Math.round((2 * last) / 3), last] : points.map((_, i) => i);
  return (
    <figure className="c-line-chart" style={{ margin: 0 }} aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img">
        <defs>
          <linearGradient id="c-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6a9fc6" stopOpacity="0.22" />
            <stop offset="1" stopColor="#6a9fc6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} />
            <text className="axis" x={pad.l - 8} y={y(t) + 4} textAnchor="end">
              {t.toLocaleString("en-US")}
            </text>
          </g>
        ))}
        <path className="area" d={`${path} L${x(last).toFixed(1)},${H - pad.b} L${pad.l},${H - pad.b} Z`} />
        <path className="line" d={path} />
        <circle className="dot" cx={x(last)} cy={y(points[last].y)} r="4.5" />
        {marks.map((i, n) => (
          <text key={i} className="axis" x={x(i)} y={H - 6} textAnchor={n === 0 ? "start" : n === marks.length - 1 ? "end" : "middle"}>
            {points[i].x}
          </text>
        ))}
      </svg>
    </figure>
  );
}
