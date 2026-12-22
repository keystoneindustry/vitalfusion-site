import { requireCoach } from "@/lib/auth";
import { loadRoster } from "@/lib/clients-roster";
import { daysBetween, formatDate, timeAgo, todayIn } from "@/lib/dates";
import { money } from "@/lib/revenue";
import { moneyComing } from "@/lib/roster";
import { Bars, PageHead, Panel, Stat, Stats } from "../ui";
import Link from "next/link";
import { headers } from "next/headers";
import { coachingSummary } from "@/lib/client-input";
import { driveConfigured } from "@/lib/drive";
import { listLegalRequests, planSummary } from "@/lib/legal";
import LegalRowActions from "../legal/LegalRow";
import ClientRow from "./ClientRow";

export const metadata = { title: "Clients · Vital Fusion" };

/** Who Tyler is coaching right now, from signed agreements (Legal tab) and the payments that match them. */
export default async function RosterPage() {
  await requireCoach("/coach/roster");
  const [{ roster, money: rev }, legal, h] = await Promise.all([loadRoster(), listLegalRequests(), headers()]);
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "app.vitalfusioncoaching.com"}`;
  const waiting = legal.filter((l) => l.status === "sent" && l.program !== "challenge");
  const docs = new Map(legal.map((l) => [l.id, { pdf: l.status === "signed" && Boolean(l.pdf_path), drive: l.drive_folder_url ?? null }]));
  const today = todayIn();
  const driveOn = driveConfigured();
  const coming = moneyComing(roster, today);
  const anyComing = coming.owed > 0 || coming.months.some((m) => m.total > 0);
  const current = roster.clients.filter((c) => c.status !== "ended" && c.program !== "challenge");
  const ended = roster.clients.filter((c) => c.status === "ended" && c.program !== "challenge");
  const inChallenge = roster.clients.filter((c) => c.status !== "ended" && c.program === "challenge").length;
  const late = roster.clients.filter((c) => (c.plan?.behind ?? 0) > 0 || c.paymentLate);
  const noMoney = rev.stripe !== "ok" && rev.commas !== "ok";

  return (
    <>
      <PageHead title="Clients" sub="Everyone you're coaching, what they've paid, and who's coming up for renewal.">
        <Link href="/coach/roster/new" className="btn btn-sm">
          + Add a client
        </Link>
      </PageHead>

      <Stats>
        <Stat label="Current clients" value={roster.active} note={`${roster.clients.filter((c) => c.status === "upcoming").length} more starting soon${inChallenge ? ", challenge included" : ""}`} />
        <Stat label="Ending in 14 days" value={roster.ending.length} warn={roster.ending.length > 0} note={roster.ending.length ? roster.ending.map((c) => c.name.split(" ")[0]).join(", ") : "Nobody"} />
        <Stat label="Payments to chase" value={late.length + roster.paymentsDue.filter((p) => p.instalment.state === "due").length} warn={late.length > 0} note={late.length ? `${late.length} late` : "None late"} />
        <Stat label="Monthly clients pay" value={money(roster.monthlyRecurring)} note="A month, from their latest payments" />
      </Stats>

      {waiting.length > 0 && (
        <Panel title="Waiting for signature" count={waiting.length} id="waiting" flush>
          <ul className="c-list">
            {waiting.map((l) => {
              const sentDays = daysBetween(l.last_sent_at.slice(0, 10), today);
              return (
                <li key={l.id}>
                  <div className="c-row c-waiting">
                    <span className={`c-dot${sentDays >= 2 ? " is-gold" : ""}`} aria-hidden="true" />
                    <span className="c-row-main">
                      <b>{l.full_name}</b>
                      <span>
                        {coachingSummary(l)}
                        {planSummary(l) ? ` · ${planSummary(l)}` : ""}
                      </span>
                      <span>
                        {l.opened_at ? `Opened ${timeAgo(l.opened_at)}, not signed yet` : "Hasn't opened it yet"} · sent {timeAgo(l.last_sent_at)} to {l.email}
                        {l.drive_folder_url ? " · " : ""}
                        {l.drive_folder_url && (
                          <a href={l.drive_folder_url} target="_blank" rel="noopener noreferrer">
                            Drive folder
                          </a>
                        )}
                      </span>
                    </span>
                    <LegalRowActions id={l.id} signed={false} link={`${origin}/sign/${l.token}`} name={l.full_name} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {inChallenge > 0 && (
        <p className="notice">
          {inChallenge} more in the 90 Day Challenge. <Link href="/coach/challenge">Open the challenge tab</Link>
        </p>
      )}
      {!driveOn && <p className="notice notice-warn">Google Drive isn't connected yet, so client folders aren't being made. Agreements still send and sign as normal.</p>}

      {noMoney && <p className="notice notice-warn">Payments couldn't be read from Stripe or Commas, so "paid" amounts are empty.</p>}

      {current.length === 0 ? (
        <Panel title="No current clients yet">
          <p className="c-empty">Click “Add a client” to send someone their agreement. They show up here once they sign.</p>
        </Panel>
      ) : (
        <div className="c-leads">
          <div className="c-leads-head c-client-head" aria-hidden="true">
            <span>Name</span>
            <span>Type</span>
            <span>Where they are</span>
            <span>Ends</span>
            <span>Paid</span>
            <span>Status</span>
          </div>
          {current.map((c) => (
            <ClientRow key={`${c.id}-${c.note ?? ""}-${c.end ?? ""}-${c.start}-${c.billing}-${c.weeks ?? ""}-${c.name}`} c={c} pdf={docs.get(c.id)?.pdf ?? false} driveOn={driveOn} />
          ))}
        </div>
      )}
      <p className="c-foot">
        Clients come from signed agreements, plus anyone you add. Payments are matched by email, or by the full name on the payment, so a client who pays under a different name
        shows $0 here and their payment appears under "Paid, not on your client list".
      </p>

      {anyComing && (
        <>
          <h2 className="c-section-title" id="money">Money coming in</h2>
          <Stats>
            <Stat label="Still owed on payment plans" value={money(coming.owed)} note={`${coming.upcoming.length} payment${coming.upcoming.length === 1 ? "" : "s"} left`} />
            <Stat label="Late right now" value={money(coming.late)} warn={coming.late > 0} note={coming.late > 0 ? "Past its due date" : "Nothing late"} />
            <Stat label={`Expected in ${coming.months[0].label}`} value={money(coming.months[0].total)} note="Still to come this month" />
            <Stat label={`Expected in ${coming.months[1].label}`} value={money(coming.months[1].total)} note={`${money(coming.months[1].plans)} plans · ${money(coming.months[1].monthly)} monthly`} />
          </Stats>
          <div className="c-grid c-grid-2">
            <Panel title="Next 6 months" foot="Blue is payment-plan payments falling due (late ones count in this month). Gold is what your monthly clients pay, for as long as they stay. Paid-in-full clients add nothing here: that money is already in.">
              <Bars data={coming.months.map((m) => ({ label: m.label, value: m.plans, b: m.monthly, show: money(Math.round(m.total)) }))} height={190} />
              <p className="c-legend">
                <span>
                  <i /> Payment plans
                </span>
                <span>
                  <i className="is-b" /> Monthly clients
                </span>
              </p>
            </Panel>
            <Panel title="Next payments due" count={coming.upcoming.length} flush>
              {coming.upcoming.length === 0 ? (
                <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No payment-plan payments outstanding.</p>
              ) : (
                <div className="c-table-wrap">
                  <table className="c-table">
                    <tbody>
                      {coming.upcoming.slice(0, 8).map((u, i) => (
                        <tr key={i}>
                          <td>
                            <b>{u.name}</b>
                            <small>{u.down ? "Money down" : "Monthly payment"}</small>
                          </td>
                          <td className={u.state === "late" ? "c-down" : u.state === "due" ? "c-up" : "c-dim"} style={{ whiteSpace: "nowrap" }}>
                            {u.state === "late" ? "Late · was due " : "Due "}
                            {formatDate(u.due, u.due.slice(0, 4) !== today.slice(0, 4))}
                          </td>
                          <td className="num is-strong">{money(u.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>
        </>
      )}

      {roster.unmatched.length > 0 && (
        <Panel title="Paid, not on your client list" count={roster.unmatched.length} flush foot="Payments in the last 60 days that don't match anyone on your client list. Usually someone to add as a client, or a client who paid under another name.">
          <div className="c-table-wrap">
            <table className="c-table">
              <tbody>
                {roster.unmatched.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <b>{p.who}</b>
                      <small>
                        {formatDate(new Date(p.created * 1000).toISOString().slice(0, 10), false)} · {p.what}
                        {p.email ? ` · ${p.email}` : ""}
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
        </Panel>
      )}

      {ended.length > 0 && (
        <>
          <h2 className="c-section-title">Past clients</h2>
          <div className="c-leads">
            {ended.map((c) => (
              <ClientRow key={`${c.id}-${c.note ?? ""}-${c.end ?? ""}-${c.start}-${c.billing}-${c.weeks ?? ""}-${c.name}`} c={c} pdf={docs.get(c.id)?.pdf ?? false} driveOn={driveOn} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
