import { requireCoach } from "@/lib/auth";
import { loadPeople } from "@/lib/crm";
import { bySource, kindLabel, leadsByWeek } from "@/lib/crm-logic";
import { addDays, formatDate, todayIn } from "@/lib/dates";
import { money } from "@/lib/revenue";
import { loadRevenueOnce } from "@/lib/clients-roster";
import { callStats, loadOutcomes } from "@/lib/call-outcomes";
import { db } from "@/lib/supabase";
import { loadPastStrategyCalls, loadUpcomingCalls } from "@/lib/cal";
import { getSettings } from "@/lib/settings";
import { AI_FEATURES } from "@/lib/ai-features";
import CallSchedule from "../CallSchedule";
import { Bars, Funnel, Meter, PageHead, Panel, pct, Stat, Stats } from "../ui";
import GoalsForm from "./GoalsForm";
import OutcomeButtons from "./OutcomeButtons";
import PrecallForm from "./PrecallForm";

export const metadata = { title: "Business · Vital Fusion" };

type AiRow = { feature: string; cost_usd: number | null; created_at: string };

/** How the business is running: money in (Stripe + Commas), leads and where they come from, conversion, costs. */
export default async function BusinessPage() {
  await requireCoach("/coach/business");
  const today = todayIn();
  const monthStart = `${today.slice(0, 8)}01`;
  const lastMonthStart = `${addDays(monthStart, -1).slice(0, 8)}01`;
  const [{ people, funnel }, ai, clients, signed, money_, schedule, settings, pastCalls, outcomes] = await Promise.all([
    loadPeople(),
    db<AiRow[]>(`ai_usage?select=feature,cost_usd,created_at&created_at=gte.${lastMonthStart}T00:00:00Z&limit=20000`).catch(() => [] as AiRow[]),
    db<{ stage: string }[]>("clients?select=stage").catch(() => []),
    db<{ id: string }[]>("legal_requests?select=id&status=eq.signed").catch(() => []),
    loadRevenueOnce(),
    loadUpcomingCalls(),
    getSettings(),
    loadPastStrategyCalls(),
    loadOutcomes().catch(() => []),
  ]);
  const outcomeOf = new Map(outcomes.map((o) => [o.booking_uid, o]));
  const calls = callStats(pastCalls, outcomes);
  const callDay = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));
  const { revenue, stripe, commas } = money_;
  const connected = stripe === "ok" || commas === "ok";
  const now = revenue.months[revenue.months.length - 1];
  const showSplit = commas === "ok" && stripe === "ok";

  const weeks = leadsByWeek(funnel, today, 8);
  const kinds = new Map<string, number>();
  for (const f of funnel) kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
  const kindRows = [...kinds.entries()].sort((a, b) => b[1] - a[1]);
  const sources = bySource(people);
  const topSource = Math.max(1, ...sources.map((s) => s.people));
  const applied = people.filter((p) => p.applied).length;
  const becameClients = people.filter((p) => p.status === "client").length;
  const currentClients = clients.filter((c) => c.stage !== "lead" && c.stage !== "finished").length + signed.length;

  // AI spend: this month by feature, and last month's total to compare against.
  const aiThis = ai.filter((r) => r.created_at.slice(0, 10) >= monthStart);
  const aiLast = ai.filter((r) => r.created_at.slice(0, 10) < monthStart);
  const sum = (rows: AiRow[]) => rows.reduce((n, r) => n + (Number(r.cost_usd) || 0), 0);
  const byFeature = new Map<string, { n: number; cost: number }>();
  for (const r of aiThis) {
    const row = byFeature.get(r.feature) ?? { n: 0, cost: 0 };
    row.n++;
    row.cost += Number(r.cost_usd) || 0;
    byFeature.set(r.feature, row);
  }
  const usd = (n: number) => `$${n.toFixed(2)}`;

  const sourceNote =
    stripe === "error" && commas === "error"
      ? "Stripe and Commas both refused their keys, so nothing can be shown. Check STRIPE_READ_KEY and COMMAS_API_KEY in Vercel."
      : stripe === "error"
        ? "Stripe refused its key (STRIPE_READ_KEY in Vercel), so this is Commas only."
        : commas === "error"
          ? "Commas refused its key (COMMAS_API_KEY in Vercel), so this is Stripe only."
          : commas === "off" && stripe === "ok"
            ? "Stripe only for now. Commas payments are added once its key is in Vercel."
            : stripe === "off" && commas === "ok"
              ? "Commas only. Stripe isn't connected."
              : !connected
                ? "Neither Stripe nor Commas is connected."
                : "Stripe and Commas added together, after refunds, before processing fees.";

  return (
    <>
      <PageHead title="Business" sub="Money in, leads, and how well they turn into clients." />

      <Stats>
        <Stat
          label="Revenue this month"
          value={connected ? money(revenue.thisMonth) : "–"}
          note={showSplit ? `Stripe ${money(now.stripe)} · Commas ${money(now.commas)}` : connected ? `${revenue.count} payment${revenue.count === 1 ? "" : "s"}` : "Not connected"}
        />
        <Stat
          label="Last month"
          value={connected ? money(revenue.lastMonth) : "–"}
          note={connected && revenue.lastMonth > 0 ? `${revenue.thisMonth >= revenue.lastMonth ? "+" : "−"}${money(Math.abs(revenue.thisMonth - revenue.lastMonth))} so far this month` : undefined}
          tone={connected && revenue.lastMonth > 0 ? (revenue.thisMonth >= revenue.lastMonth ? "up" : "down") : undefined}
        />
        <Stat label="Last 30 days" value={connected ? money(revenue.last30) : "–"} note="Rolling, not by calendar month" />
        <Stat label="Current clients" value={currentClients} note="Signed agreements" />
      </Stats>

      <div className="c-grid c-grid-32">
        <Panel title="Revenue by month" foot={sourceNote}>
          <Bars data={revenue.months.map((m) => ({ label: m.label, value: m.stripe, b: m.commas, show: money(Math.round(m.total)) }))} height={210} />
          {commas === "ok" && (
            <p className="c-legend">
              <span>
                <i /> Stripe
              </span>
              <span>
                <i className="is-b" /> Commas
              </span>
            </p>
          )}
        </Panel>
        <Panel title="Recent payments" flush>
          {revenue.recent.length === 0 ? (
            <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No payments yet.</p>
          ) : (
            <div className="c-table-wrap">
              <table className="c-table">
                <tbody>
                  {revenue.recent.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <b>{p.who}</b>
                        <small>
                          {formatDate(new Date(p.created * 1000).toISOString().slice(0, 10), false)} · {p.what}
                        </small>
                      </td>
                      <td>
                        <span className="c-tag is-plain">{p.source === "commas" ? "Commas" : "Stripe"}</span>
                      </td>
                      <td className="num is-strong">{money(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <div className="c-grid c-grid-2">
        <Panel title="Leads per week" foot="Every signup on the website. The last bar is this week so far.">
          <Bars data={weeks.map((w) => ({ label: formatDate(w.week, false), value: w.count, show: String(w.count) }))} height={180} />
        </Panel>
        <Panel title="Lead to client" foot="Everyone who has ever signed up for anything, counted once.">
          <Funnel
            steps={[
              { label: "People", value: people.length, note: "all leads" },
              { label: "Applied", value: applied, note: `${pct(applied, people.length)} of people` },
              { label: "Became clients", value: becameClients, note: `${pct(becameClients, people.length)} of people` },
            ]}
          />
        </Panel>
      </div>

      <div className="c-grid c-grid-32">
        <Panel title="Where leads come from" flush foot="Each person is counted once, under the first place they signed up from.">
          <div className="c-table-wrap">
            <table className="c-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>People</th>
                  <th className="num">Applied</th>
                  <th className="num">Clients</th>
                  <th className="num">Lead → client</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((s) => (
                  <tr key={s.source}>
                    <td className="is-strong">
                      <span className="c-cap">{s.source}</span>
                    </td>
                    <td>
                      <Meter value={s.people} max={topSource} />
                    </td>
                    <td className="num">{s.applied}</td>
                    <td className="num">{s.clients}</td>
                    <td className="num c-dim">{pct(s.clients, s.people)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="What they signed up for" flush foot="Signups, so one person can count more than once.">
          <div className="c-table-wrap">
            <table className="c-table">
              <tbody>
                {kindRows.map(([k, n]) => (
                  <tr key={k}>
                    <td className="is-strong">{kindLabel(k)}</td>
                    <td>
                      <Meter value={n} max={kindRows[0]?.[1] ?? 1} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel
        title="Strategy call results"
        meta={pastCalls.length ? `Last 45 days · ${calls.showRate === null ? "–" : `${calls.showRate}%`} showed · ${calls.closeRate === null ? "–" : `${calls.closeRate}%`} of those became clients` : undefined}
        flush
        foot={pastCalls.length ? `Mark each call after it happens. ${calls.unmarked ? `${calls.unmarked} still to mark. ` : ""}Show rate counts only calls you've marked.` : undefined}
      >
        {pastCalls.length === 0 ? (
          <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No strategy sessions in the last 45 days. Once one has happened, it shows here to mark.</p>
        ) : (
          <div className="c-table-wrap">
            <table className="c-table">
              <tbody>
                {pastCalls.slice(0, 15).map((c) => {
                  const o = outcomeOf.get(c.uid);
                  return (
                    <tr key={c.uid}>
                      <td>
                        <b>{c.who}</b>
                        <small>{callDay(c.start)}</small>
                      </td>
                      <td className="num">
                        <OutcomeButtons uid={c.uid} email={c.email} name={c.who} start={c.start} showed={o?.showed ?? null} closed={o?.closed ?? null} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="c-grid c-grid-2">
        <CallSchedule result={schedule} limit={12} />
        <Panel
          title="AI costs"
          meta={`${usd(sum(aiLast))} last month`}
          flush
          foot="Estimated from what each request used, at Anthropic's list prices. The exact bill is in your Anthropic console."
        >
          <div className="c-table-wrap">
            <table className="c-table">
              <thead>
                <tr>
                  <th>This month</th>
                  <th className="num">Uses</th>
                  <th className="num">Cost</th>
                </tr>
              </thead>
              <tbody>
                {byFeature.size === 0 ? (
                  <tr>
                    <td colSpan={3} className="c-dim">Nothing used yet this month.</td>
                  </tr>
                ) : (
                  [...byFeature.entries()]
                    .sort((a, b) => b[1].cost - a[1].cost)
                    .map(([f, r]) => (
                      <tr key={f}>
                        <td className="is-strong">{AI_FEATURES[f] ?? f.replace(/_/g, " ")}</td>
                        <td className="num">{r.n}</td>
                        <td className="num">{usd(r.cost)}</td>
                      </tr>
                    ))
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="num">{aiThis.length}</td>
                  <td className="num">{usd(sum(aiThis))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Goals and weekly summary" id="settings">
        <GoalsForm revenue={settings.goal_revenue} clients={settings.goal_clients} leads={settings.goal_leads} weekly={settings.weekly_email !== "off"} />
      </Panel>

      <Panel title="Strategy session reminder" id="precall" meta={settings.precall_video_url ? "On" : "Off until you add a video"}>
        <p className="c-foot" style={{ margin: "0 0 14px", maxWidth: "80ch" }}>
          About 4 hours before every strategy session booked in Cal.com, the person who booked gets an email from you with the call time (in their time
          zone), the join link and this video.
        </p>
        <div style={{ maxWidth: 560 }}>
          <PrecallForm initial={settings.precall_video_url} />
        </div>
      </Panel>
    </>
  );
}
