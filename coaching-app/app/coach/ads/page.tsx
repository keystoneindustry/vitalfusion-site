import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { AD_RANGES, adsReport, byCampaign, costPer, UNTRACKED_KEY, type AdRow, type SpendRow } from "@/lib/ads";
import { loadBookedEmails } from "@/lib/cal";
import { clientEmails, loadCrmRows, loadFunnel } from "@/lib/crm";
import { buildPeople } from "@/lib/crm-logic";
import { addDays, formatDate, todayIn } from "@/lib/dates";
import { money } from "@/lib/revenue";
import { db } from "@/lib/supabase";
import { Funnel, PageHead, Panel, pct, Stat, Stats } from "../ui";

export const metadata = { title: "Ads · Vital Fusion" };

const num = (n: number | null) => (n === null ? "–" : n.toLocaleString("en-US"));
const each = (spend: number | null, n: number) => (costPer(spend, n) === "–" ? undefined : `${costPer(spend, n)} each`);
const cash = (n: number | null) => (n === null ? "–" : money(Math.round(n * 100) / 100));
const ctr = (r: AdRow) => (r.impressions && r.clicks !== null ? `${((r.clicks / r.impressions) * 100).toFixed(1)}%` : "–");

/** One line of the ads table. `sub` is the small grey line under the name. */
function Row({ r, sub, names }: { r: AdRow; sub?: string; names?: boolean }) {
  return (
    <tr>
      <td className="c-cell-main">
        <b>{r.ad}</b>
        {sub && <small>{sub}</small>}
        {names && r.names.length > 0 && (
          <details className="c-ad-names">
            <summary>
              {r.names.length} {r.names.length === 1 ? "person" : "people"}
            </summary>
            <p className="c-people">
              {r.names
                .slice(0, 40)
                .map((x) => `${x.lead}${x.stage === "lead" ? "" : ` (${x.stage === "booked" ? "call booked" : x.stage})`}`)
                .join(" · ")}
              {r.names.length > 40 ? ` · +${r.names.length - 40} more` : ""}
            </p>
          </details>
        )}
      </td>
      <td className="num is-strong">{cash(r.spend)}</td>
      <td className="num">{num(r.impressions)}</td>
      <td className="num">{num(r.clicks)}</td>
      <td className="num c-dim">{ctr(r)}</td>
      <td className="num is-strong">{r.leads}</td>
      <td className="num">{costPer(r.spend, r.leads)}</td>
      <td className="num">{r.qualified}</td>
      <td className="num">{r.booked}</td>
      <td className="num is-strong">{r.clients}</td>
      <td className="num">{costPer(r.spend, r.clients)}</td>
    </tr>
  );
}

function Head({ first }: { first: string }) {
  return (
    <thead>
      <tr>
        <th>{first}</th>
        <th className="num">Spent</th>
        <th className="num">Views</th>
        <th className="num">Clicks</th>
        <th className="num">Clicked</th>
        <th className="num">Leads</th>
        <th className="num">Per lead</th>
        <th className="num">Qualified</th>
        <th className="num">Booked</th>
        <th className="num">Clients</th>
        <th className="num">Per client</th>
      </tr>
    </thead>
  );
}

/** Every Meta ad: what it cost, the leads it brought and how far they got (lead → qualified → booked a call → client). */
export default async function AdsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireCoach("/coach/ads");
  const sp = await searchParams;
  const today = todayIn();
  const range = AD_RANGES.find((r) => r.value === sp.range) ?? AD_RANGES[1];
  const since = range.days ? addDays(today, -(range.days - 1)) : null;

  const [funnelAll, crm, clients, bookedEmails, spendAll] = await Promise.all([
    loadFunnel(),
    loadCrmRows(),
    clientEmails(),
    loadBookedEmails(),
    db<SpendRow[]>("ad_spend?select=day,ad_id,ad_name,adset_name,campaign_name,spend,impressions,clicks&limit=20000").catch(() => [] as SpendRow[]),
  ]);
  // A lead counts in a range by when they first signed up; their later steps (call, client) count whenever they happen.
  const people = buildPeople(funnelAll, crm, clients).filter((p) => !since || p.firstSeen.slice(0, 10) >= since);
  const spend = spendAll.filter((s) => !since || s.day >= since);
  const { rows, total } = adsReport(people, spend, bookedEmails);
  const campaigns = byCampaign(rows);
  const spendThrough = spendAll.reduce((m, s) => (s.day > m ? s.day : m), "");
  const hasSpend = spendAll.length > 0;
  // Best first: ads that brought clients, then leads, then by spend.
  const sorted = [...rows].sort((a, b) => b.clients - a.clients || b.booked - a.booked || b.leads - a.leads || (b.spend ?? 0) - (a.spend ?? 0));

  return (
    <>
      <PageHead title="Ads" sub={`Every Meta ad: what it cost, the leads it brought, and how far they got.${hasSpend ? ` Spend is through ${formatDate(spendThrough, false)}.` : ""}`}>
        <nav className="c-seg" aria-label="Time range">
          {AD_RANGES.map((r) => (
            <Link key={r.value} href={`/coach/ads?range=${r.value}`} aria-current={range.value === r.value ? "true" : undefined} scroll={false}>
              {r.label}
            </Link>
          ))}
        </nav>
      </PageHead>

      {!hasSpend && <p className="notice notice-warn">Ad spend isn't coming in, so costs show “–” and only ads that brought a lead are listed.</p>}

      <Stats cols={5}>
        <Stat label="Spent" value={cash(total.spend)} note={`${num(total.clicks)} clicks · ${costPer(total.spend, total.clicks ?? 0)} per click`} />
        <Stat label="Leads" value={total.leads} note={each(total.spend, total.leads)} />
        <Stat label="Qualified" value={total.qualified} note={each(total.spend, total.qualified)} />
        <Stat label="Booked a call" value={total.booked} note={each(total.spend, total.booked)} />
        <Stat label="Clients" value={total.clients} note={each(total.spend, total.clients) ?? "None yet"} />
      </Stats>

      <div className="c-grid c-grid-23">
        <Panel title="From lead to client" foot="Qualified = applied, or you marked them “In conversation” or further in the CRM, or they booked a call. Booked = a Cal.com booking, or marked “Call booked”.">
          <Funnel
            steps={[
              { label: "Leads", value: total.leads, note: costPer(total.spend, total.leads) === "–" ? "" : `${costPer(total.spend, total.leads)} each` },
              { label: "Qualified", value: total.qualified, note: `${pct(total.qualified, total.leads)} of leads` },
              { label: "Booked a call", value: total.booked, note: `${pct(total.booked, total.leads)} of leads` },
              { label: "Clients", value: total.clients, note: `${pct(total.clients, total.booked)} of calls` },
            ]}
          />
        </Panel>
        <Panel title="By campaign" flush>
          {campaigns.length === 0 ? (
            <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No campaigns in this range.</p>
          ) : (
            <div className="c-table-wrap">
              <table className="c-table">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th className="num">Spent</th>
                    <th className="num">Leads</th>
                    <th className="num">Per lead</th>
                    <th className="num">Booked</th>
                    <th className="num">Clients</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((r) => (
                    <tr key={r.key}>
                      <td className="is-strong">{r.ad}</td>
                      <td className="num">{cash(r.spend)}</td>
                      <td className="num is-strong">{r.leads}</td>
                      <td className="num">{costPer(r.spend, r.leads)}</td>
                      <td className="num">{r.booked}</td>
                      <td className="num is-strong">{r.clients}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Each ad" count={rows.filter((r) => r.key !== UNTRACKED_KEY).length} flush foot="Best first: clients, then calls booked, then leads. “Clicked” is the share of people who saw the ad and clicked it.">
        {rows.length === 0 ? (
          <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No leads from ads in this range yet.</p>
        ) : (
          <div className="c-table-wrap">
            <table className="c-table">
              <Head first="Ad" />
              <tbody>
                {sorted.map((r) => (
                  <Row
                    key={r.key}
                    r={r}
                    names
                    sub={r.key === UNTRACKED_KEY ? "From before your ad links carried the ad's name" : [r.campaign, r.adset].filter(Boolean).join(" · ") || undefined}
                  />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="num">{cash(total.spend)}</td>
                  <td className="num">{num(total.impressions)}</td>
                  <td className="num">{num(total.clicks)}</td>
                  <td className="num">{ctr(total)}</td>
                  <td className="num">{total.leads}</td>
                  <td className="num">{costPer(total.spend, total.leads)}</td>
                  <td className="num">{total.qualified}</td>
                  <td className="num">{total.booked}</td>
                  <td className="num">{total.clients}</td>
                  <td className="num">{costPer(total.spend, total.clients)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
