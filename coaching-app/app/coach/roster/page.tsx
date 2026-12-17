import { requireCoach } from "@/lib/auth";
import { loadRoster } from "@/lib/clients-roster";
import { formatDate, todayIn } from "@/lib/dates";
import { money } from "@/lib/revenue";
import { PageHead, Panel, Stat, Stats } from "../ui";
import AddClient from "./AddClient";
import ClientRow from "./ClientRow";

export const metadata = { title: "Clients · Vital Fusion" };

/** Who Tyler is coaching right now, from signed agreements (Legal tab) and the payments that match them. */
export default async function RosterPage() {
  await requireCoach("/coach/roster");
  const { roster, money: rev } = await loadRoster();
  const current = roster.clients.filter((c) => c.status !== "ended");
  const ended = roster.clients.filter((c) => c.status === "ended");
  const late = roster.clients.filter((c) => (c.plan?.behind ?? 0) > 0 || c.paymentLate);
  const noMoney = rev.stripe !== "ok" && rev.commas !== "ok";

  return (
    <>
      <PageHead title="Clients" sub="Everyone you're coaching, what they've paid, and who's coming up for renewal." />

      <Stats>
        <Stat label="Current clients" value={roster.active} note={`${current.filter((c) => c.status === "upcoming").length} more starting soon`} />
        <Stat label="Ending in 14 days" value={roster.ending.length} warn={roster.ending.length > 0} note={roster.ending.length ? roster.ending.map((c) => c.name.split(" ")[0]).join(", ") : "Nobody"} />
        <Stat label="Payments to chase" value={late.length + roster.paymentsDue.filter((p) => p.instalment.state === "due").length} warn={late.length > 0} note={late.length ? `${late.length} late` : "None late"} />
        <Stat label="Monthly clients pay" value={money(roster.monthlyRecurring)} note="A month, from their latest payments" />
      </Stats>

      <AddClient today={todayIn()} />

      {noMoney && <p className="notice notice-warn">Payments couldn't be read from Stripe or Commas, so "paid" amounts are empty.</p>}

      {current.length === 0 ? (
        <Panel title="No current clients yet">
          <p className="c-empty">A client shows up here once they sign the agreement you send from the Legal tab, or when you add them yourself.</p>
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
            <ClientRow key={`${c.id}-${c.note ?? ""}-${c.end ?? ""}-${c.start}-${c.billing}-${c.weeks ?? ""}-${c.name}`} c={c} />
          ))}
        </div>
      )}
      <p className="c-foot">
        Clients come from signed agreements, plus anyone you add. Payments are matched by email, or by the full name on the payment, so a client who pays under a different name
        shows $0 here and their payment appears under "Paid, not on your client list".
      </p>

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
              <ClientRow key={`${c.id}-${c.note ?? ""}-${c.end ?? ""}-${c.start}-${c.billing}-${c.weeks ?? ""}-${c.name}`} c={c} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
