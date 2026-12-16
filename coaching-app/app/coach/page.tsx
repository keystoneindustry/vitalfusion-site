import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { loadPeople } from "@/lib/crm";
import { followUps, leadsByWeek, STATUSES } from "@/lib/crm-logic";
import { addDays, daysBetween, formatDate, todayIn } from "@/lib/dates";
import { listLegalRequests } from "@/lib/legal";
import { followerHistory, latestSnapshot } from "@/lib/social";
import { loadAllRevenue, money } from "@/lib/revenue";
import { loadUpcomingCalls } from "@/lib/cal";
import CallSchedule from "./CallSchedule";
import { Bars, PageHead, Panel, Stat, Stats } from "./ui";

export const metadata = { title: "Home · Vital Fusion" };

function greeting(): string {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

type Todo = { hot: boolean; gold?: boolean; title: string; note: string; href: string };

/** Home: the four numbers that matter, what needs Tyler today, his calls, and where every lead stands. */
export default async function HomeBase() {
  await requireCoach("/coach");
  const today = todayIn();
  const safe = <T,>(p: Promise<T>, fallback: T, what: string) =>
    p.catch((err) => {
      console.error(`Home: ${what} failed`, err);
      return fallback;
    });

  const [{ people, funnel }, legal, snap, history, money_, schedule] = await Promise.all([
    safe(loadPeople(), { people: [], funnel: [] }, "leads"),
    safe(listLegalRequests(), [], "legal"),
    safe(latestSnapshot(), null, "social"),
    safe(followerHistory(8), [], "followers"),
    loadAllRevenue(),
    loadUpcomingCalls(),
  ]);
  const revenue = money_.revenue;
  const anyRevenue = money_.stripe === "ok" || money_.commas === "ok";
  const due = followUps(people, today);
  const waiting = legal.filter((l) => l.status === "sent");
  const stale = waiting.filter((l) => daysBetween(l.last_sent_at.slice(0, 10), today) >= 2);

  // Today's list, most important first.
  const todos: Todo[] = [];
  for (const d of due.slice(0, 7)) {
    todos.push({ hot: d.priority === 0, title: `Follow up with ${d.person.name}`, note: d.reason, href: `/coach/crm?show=followup#lead-${d.person.key.replace(/[^a-z0-9]/gi, "-")}` });
  }
  if (due.length > 7) todos.push({ hot: false, title: `${due.length - 7} more to follow up with`, note: "See the full list in your CRM", href: "/coach/crm?show=followup" });
  for (const l of stale) {
    todos.push({ hot: false, gold: true, title: `${l.full_name} hasn't signed their agreement`, note: `${l.opened_at ? "Opened it" : "Hasn't opened it"} · sent ${daysBetween(l.last_sent_at.slice(0, 10), today)} days ago`, href: "/coach/legal" });
  }

  const weekAgo = addDays(today, -7);
  const twoWeeksAgo = addDays(today, -14);
  const day = (iso: string) => iso.slice(0, 10);
  const leadsThis = funnel.filter((f) => day(f.created_at) > weekAgo).length;
  const leadsPrev = funnel.filter((f) => day(f.created_at) > twoWeeksAgo && day(f.created_at) <= weekAgo).length;
  const appsThis = funnel.filter((f) => f.kind === "application" && day(f.created_at) > weekAgo).length;
  const appsPrev = funnel.filter((f) => f.kind === "application" && day(f.created_at) > twoWeeksAgo && day(f.created_at) <= weekAgo).length;
  const followers = snap?.account.followers;
  const followerChange = typeof followers === "number" && history.length > 1 ? followers - history[0].followers : null;
  const diff = leadsThis - leadsPrev;
  const revDiff = revenue.thisMonth - revenue.lastMonth;
  const weeks = leadsByWeek(funnel, today, 8);
  const pipeline = STATUSES.map((s) => ({ ...s, n: people.filter((p) => p.status === s.value).length }));
  const vs = (n: number) => (n === 0 ? "Same as the week before" : `${n > 0 ? "+" : ""}${n} vs the week before`);

  return (
    <>
      <PageHead kicker={formatDate(today)} title={`${greeting()}, Tyler`} />

      <Stats>
        <Stat
          href="/coach/business"
          label="Revenue this month"
          value={anyRevenue ? money(revenue.thisMonth) : "–"}
          note={anyRevenue ? `${money(revenue.lastMonth)} last month` : "Not connected"}
          tone={anyRevenue && revDiff > 0 ? "up" : undefined}
        />
        <Stat href="/coach/crm?show=all" label="New leads, 7 days" value={leadsThis} note={vs(diff)} tone={diff > 0 ? "up" : diff < 0 ? "down" : undefined} />
        <Stat href="/coach/crm?show=all" label="Applications, 7 days" value={appsThis} note={vs(appsThis - appsPrev)} tone={appsThis > appsPrev ? "up" : appsThis < appsPrev ? "down" : undefined} />
        <Stat
          href="/coach/social"
          label="Instagram followers"
          value={typeof followers === "number" ? followers.toLocaleString("en-US") : "–"}
          note={followerChange === null ? `${(snap?.account.views ?? 0).toLocaleString("en-US")} views in 28 days` : `${followerChange >= 0 ? "+" : ""}${followerChange} this week`}
          tone={followerChange === null ? undefined : followerChange >= 0 ? "up" : "down"}
        />
      </Stats>

      <div className="c-grid c-grid-32">
        <Panel title="Do today" count={todos.length} flush>
          {todos.length === 0 ? (
            <p className="c-empty" style={{ padding: "4px 18px 12px" }}>You're all caught up.</p>
          ) : (
            <ul className="c-list">
              {todos.map((t, i) => (
                <li key={i}>
                  <Link href={t.href} className="c-row">
                    <span className={`c-dot${t.hot ? " is-hot" : t.gold ? " is-gold" : ""}`} aria-hidden="true" />
                    <span className="c-row-main">
                      <b>{t.title}</b>
                      <span>{t.note}</span>
                    </span>
                    <span className="c-chev" aria-hidden="true">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <CallSchedule result={schedule} limit={6} />
      </div>

      <div className="c-grid c-grid-32">
        <Panel title="Leads per week" action={{ href: "/coach/business", label: "Business" }} foot="Every signup on the website. The last bar is this week so far.">
          <Bars data={weeks.map((w) => ({ label: formatDate(w.week, false), value: w.count, show: String(w.count) }))} height={170} />
        </Panel>
        <Panel title="Where your leads stand" action={{ href: "/coach/crm?show=all", label: "CRM" }} flush>
          <ul className="c-list">
            {pipeline.map((s) => (
              <li key={s.value}>
                <Link href={`/coach/crm?show=${s.value}`} className="c-row">
                  <span className={`c-tag s-${s.value}`}>{s.label}</span>
                  <span className="c-row-main" />
                  <span className="c-row-side" style={{ color: "var(--c-text)", fontWeight: 650, fontSize: 15 }}>{s.n}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/coach/legal" className="c-row">
                <span className="c-row-main">
                  <span>Agreements waiting for a signature</span>
                </span>
                <span className="c-row-side" style={{ color: waiting.length ? "var(--c-gold)" : undefined, fontWeight: 650, fontSize: 15 }}>{waiting.length}</span>
              </Link>
            </li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
