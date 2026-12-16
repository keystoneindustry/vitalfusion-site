import { after } from "next/server";
import { requireCoach } from "@/lib/auth";
import { loadFunnel } from "@/lib/crm";
import { addDays, timeAgo, todayIn } from "@/lib/dates";
import { buildMagnets, countBySubject, type EmailCount, type MagnetView } from "@/lib/lead-magnets";
import { isStale, lastSync, loadAutomations, loadEmailRows, resendReadConfigured, syncResend } from "@/lib/resend-read";
import { Meter, PageHead, Panel, pct, Stat, Stats } from "../ui";

export const metadata = { title: "Lead magnets · Vital Fusion" };
export const maxDuration = 60;

type Auto = MagnetView["automations"][number];

function Rate({ c }: { c: EmailCount }) {
  if (c.sent === 0) return <span className="c-dim">–</span>;
  const low = c.delivered / c.sent < 0.9;
  return <span className={`c-pct${low ? " is-low" : ""}`}>{pct(c.delivered, c.sent)}</span>;
}

/** One Resend automation: who's in it, and a row per email. */
function Automation({ a }: { a: Auto }) {
  const r = a.runs;
  return (
    <div className="c-auto">
      <div className="c-auto-head">
        <b>
          {a.name} <span className={`c-tag ${a.status === "enabled" ? "is-on" : "is-off"}`} style={{ marginLeft: 6 }}>{a.status === "enabled" ? "On" : "Off"}</span>
        </b>
        <span>
          {(r.total ?? 0) === 0
            ? "Nobody has entered it yet"
            : `${r.total} entered · ${r.running ?? 0} getting emails now · ${r.completed ?? 0} finished${r.stopped ? ` · ${r.stopped} stopped early` : ""}`}
        </span>
      </div>
      {a.emails.length > 0 && (
        <div className="c-table-wrap">
          <table className="c-table">
            <thead>
              <tr>
                <th style={{ width: 96 }}>When</th>
                <th>Subject</th>
                <th className="num">Sent</th>
                <th className="num">Delivered</th>
                <th className="num">Rate</th>
                <th className="num">Bounced</th>
              </tr>
            </thead>
            <tbody>
              {a.emails.map((e, i) => (
                <tr key={i}>
                  <td className="c-dim">{e.day === null ? `Email ${i + 1}` : e.day === 0 ? "Right away" : `Day ${e.day}`}</td>
                  <td className="is-strong">{e.subject || "(no subject)"}</td>
                  <td className="num">{e.sent}</td>
                  <td className="num">{e.delivered}</td>
                  <td className="num">
                    <Rate c={e} />
                  </td>
                  <td className="num">{e.bounced || <span className="c-dim">0</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Every freebie on the website: signups, the email that delivers it, and the Resend automation that follows it up. */
export default async function LeadMagnetsPage() {
  await requireCoach("/coach/magnets");
  const today = todayIn();
  const connected = resendReadConfigured();
  let state = connected ? await lastSync() : { at: null, note: null };
  if (connected && !state.at) state = await syncResend(); // first visit: fill it in now
  else if (connected && isStale(state)) after(() => syncResend().then(() => undefined)); // otherwise refresh behind the scenes

  const [funnel, automations, emails] = await Promise.all([loadFunnel(), loadAutomations().catch(() => []), loadEmailRows().catch(() => [])]);
  const { magnets, other } = buildMagnets(funnel, automations, countBySubject(emails), `${addDays(today, -7)}T00:00:00Z`);
  const top = Math.max(1, ...magnets.map((m) => m.signups));
  const total = magnets.reduce((n, m) => n + m.signups, 0);
  const total7 = magnets.reduce((n, m) => n + m.signups7, 0);
  const inFlow = (m: MagnetView) => m.automations.reduce((n, a) => n + (a.runs.running ?? 0), 0);
  const sent = magnets.reduce((n, m) => n + m.delivery.sent, 0);
  const delivered = magnets.reduce((n, m) => n + m.delivery.delivered, 0);

  return (
    <>
      <PageHead
        title="Lead magnets"
        sub={`Every freebie on your website, how many people signed up, and the follow-up emails each one sends.${connected && state.at ? ` Email numbers updated ${timeAgo(state.at)}.` : ""}`}
      />

      {!connected && <p className="notice notice-warn">Resend isn't connected, so only signups are shown.</p>}
      {connected && state.note && <p className="notice notice-warn">Couldn't read from Resend just now ({state.note}). Showing the last numbers saved.</p>}

      <Stats>
        <Stat label="Signups, all time" value={total.toLocaleString("en-US")} />
        <Stat label="Signups, last 7 days" value={total7} />
        <Stat label="Freebie emails delivered" value={connected ? pct(delivered, sent) : "–"} note={connected ? `${delivered.toLocaleString("en-US")} of ${sent.toLocaleString("en-US")} sent` : undefined} />
        <Stat label="Getting follow-ups now" value={connected ? magnets.reduce((n, m) => n + inFlow(m), 0) : "–"} />
      </Stats>

      <Panel title="Side by side" flush>
        <div className="c-table-wrap">
          <table className="c-table">
            <thead>
              <tr>
                <th>Lead magnet</th>
                <th>Signups</th>
                <th className="num">Last 7 days</th>
                <th className="num">People</th>
                <th className="num">Freebie delivered</th>
                <th className="num">In follow-ups now</th>
              </tr>
            </thead>
            <tbody>
              {magnets.map((m) => (
                <tr key={m.magnet.id}>
                  <td className="is-strong">
                    <a href={`#m-${m.magnet.id}`}>{m.magnet.name}</a>
                  </td>
                  <td>
                    <Meter value={m.signups} max={top} />
                  </td>
                  <td className="num">{m.signups7}</td>
                  <td className="num">{m.people}</td>
                  <td className="num">{connected ? <Rate c={m.delivery} /> : "–"}</td>
                  <td className="num">{connected ? inFlow(m) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {magnets.map((m) => (
        <Panel
          key={m.magnet.id}
          id={`m-${m.magnet.id}`}
          title={m.magnet.name}
          action={{ href: m.magnet.url, label: "Open page", external: true }}
          flush
        >
          <p className="c-foot" style={{ margin: 0, padding: "0 18px 12px" }}>
            {m.signups} signups from {m.people === 1 ? "1 person" : `${m.people} people`}
            {m.versions.length > 0 ? ` (${m.versions.map((v) => `${v.label}: ${v.signups}`).join(" · ")})` : ""}
            {connected && (
              <>
                {" "}
                · Delivery email “{m.magnet.deliverySubject}”: {m.delivery.sent === 0 ? "none sent yet" : `${m.delivery.delivered} delivered of ${m.delivery.sent} sent`}
                {m.delivery.bounced > 0 ? `, ${m.delivery.bounced} bounced` : ""}
              </>
            )}
          </p>
          {connected &&
            (m.automations.length === 0 ? (
              <p className="c-foot" style={{ margin: 0, padding: "0 18px 12px" }}>No follow-up automation found in Resend for this one.</p>
            ) : (
              m.automations.map((a) => <Automation key={a.id} a={a} />)
            ))}
        </Panel>
      ))}

      {connected && other.length > 0 && (
        <Panel title="Other automations" meta="In Resend, not tied to a lead magnet" flush>
          {other.map((a) => (
            <Automation key={a.id} a={a} />
          ))}
        </Panel>
      )}

      {connected && <p className="c-foot">Opens and clicks aren't tracked on your Resend domain, so only sent, delivered and bounced are shown.</p>}
    </>
  );
}
