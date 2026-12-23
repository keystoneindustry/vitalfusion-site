import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { CHALLENGE_FILES, challengeLeads, challengeNeeds, leadText, payLinkFor, smsLink, SPOTS, type ChallengeClient } from "@/lib/challenge";
import { loadChallenge, loadChallengeSettings } from "@/lib/challenge-data";
import { loadPeople } from "@/lib/crm";
import { timeAgo, todayIn } from "@/lib/dates";
import { driveConfigured } from "@/lib/drive";
import { appOrigin } from "@/lib/origin";
import { money } from "@/lib/revenue";
import { PageHead, Panel, Stat, Stats } from "../ui";
import ChallengeRow from "./ChallengeRow";
import PriceForm from "./PriceForm";

export const metadata = { title: "90 Day Challenge · Vital Fusion" };

/** Everything for The 90-Day Challenge: sign-ups from the page, forms, payments, setup, check-ins and key dates. */
export default async function ChallengePage() {
  await requireCoach("/coach/challenge");
  const [{ clients, requests, money: rev }, { people }, settings, origin] = await Promise.all([loadChallenge(), loadPeople(), loadChallengeSettings(), appOrigin()]);
  const today = todayIn();
  const leads = challengeLeads(people, requests);
  const needs = challengeNeeds(clients, today);
  const signed = clients.filter((c) => c.stage !== "forms");
  const waiting = clients.length - signed.length;
  const unpaid = signed.filter((c) => !c.money.started).length;
  const collected = clients.reduce((s, c) => s + c.payments.reduce((n, p) => n + p.amount, 0), 0);
  const running = clients.filter((c) => c.stage === "running").length;
  const groups: { title: string; list: ChallengeClient[]; first?: boolean }[] = [
    { title: "Getting set up", list: clients.filter((c) => c.stage === "forms" || c.stage === "setup") },
    { title: "Ready to start", list: clients.filter((c) => c.stage === "ready") },
    { title: "In the challenge", list: clients.filter((c) => c.stage === "running") },
    { title: "Finished", list: clients.filter((c) => c.stage === "finished") },
  ].filter((g) => g.list.length > 0);
  const noLinks = !settings.payUrl && !settings.planUrl;

  return (
    <>
      <PageHead title="90 Day Challenge" sub="Everyone in the challenge, from signing up to day 90.">
        <Link href="/coach/challenge/new" className="btn btn-sm">
          + Send forms
        </Link>
      </PageHead>

      <Stats>
        <Stat label="Spots filled" value={`${signed.length} of ${SPOTS}`} note={running ? `${running} in the challenge now` : `${Math.max(0, SPOTS - signed.length)} left`} />
        <Stat label="New sign-ups" value={leads.length} warn={leads.length > 0} note={leads.length ? "Forms not sent yet" : "Nobody waiting"} />
        <Stat label="Waiting on them" value={waiting + unpaid} note={`${waiting} to sign · ${unpaid} to pay`} />
        <Stat label="Collected" value={money(collected)} note="Commas and Stripe" />
      </Stats>

      {rev.commas !== "ok" && rev.stripe !== "ok" && <p className="notice notice-warn">Payments couldn't be read from Commas or Stripe just now, so people may show as not paid.</p>}

      {needs.length > 0 && (
        <Panel title="Needs you" count={needs.length} flush>
          <ul className="c-list">
            {needs.map((n, i) => (
              <li key={i}>
                <a className="c-row" href={`#c-${n.id}`}>
                  <span className={`c-dot${n.hot ? " is-hot" : " is-gold"}`} aria-hidden="true" />
                  <span className="c-row-main">
                    <b>{n.name}</b>
                    <span>{n.text}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {leads.length > 0 && (
        <Panel title="Signed up on the page" count={leads.length} flush foot="Text them first. Once they say yes and pick how they'll pay, send the forms.">
          <ul className="c-list">
            {leads.map((p) => (
              <li key={p.key}>
                <div className="c-row c-waiting">
                  <span className="c-dot is-hot" aria-hidden="true" />
                  <span className="c-row-main">
                    <b>{p.name}</b>
                    <span>
                      Signed up {timeAgo(p.signedUp)}
                      {p.goal ? ` · ${p.goal}` : ""}
                      {p.lastContactedAt ? ` · you reached out ${timeAgo(p.lastContactedAt)}` : ""}
                    </span>
                    <span>{(p.activities.find((a) => a.kind === "challenge")?.detail ?? p.email ?? "").replace("age:", "Age:").replace("stopped by:", "Stopped by:").replace("ready to start:", "Ready to start:")}</span>
                  </span>
                  <span className="legal-actions">
                    {p.phone && (
                      <a className="btn btn-ghost btn-sm" href={smsLink(p.phone, leadText(p.name.split(" ")[0]))}>
                        Text
                      </a>
                    )}
                    <Link className="btn btn-sm" href={`/coach/challenge/new?lead=${encodeURIComponent(p.key)}`}>
                      Send forms
                    </Link>
                    <Link className="btn-link muted" href={`/coach/crm?q=${encodeURIComponent(p.email ?? p.name)}`}>
                      Open in CRM
                    </Link>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {clients.length === 0 ? (
        <Panel title="Nobody in the challenge yet">
          <p className="c-empty">When someone says yes, tap “Send forms”. They get the health questions and the agreement in one link, and show up here right away.</p>
        </Panel>
      ) : (
        groups.map((g) => (
          <section key={g.title}>
            <h2 className="c-section-title">
              {g.title} <span className="c-count">{g.list.length}</span>
            </h2>
            <div className="c-leads">
              <div className="c-leads-head c-chal-head" aria-hidden="true">
                <span>Name</span>
                <span>Setup</span>
                <span>Payment</span>
                <span>Where they are</span>
                <span>Status</span>
              </div>
              {g.list.map((c) => (
                <ChallengeRow key={`${c.id}-${c.start}-${c.group ?? ""}-${c.note ?? ""}`} c={c} link={`${origin}/sign/${c.token}`} payLink={payLinkFor(c, settings)} driveOn={driveConfigured()} />
              ))}
            </div>
          </section>
        ))
      )}

      <div className="c-grid c-grid-32" style={{ marginTop: 18 }}>
        <Panel title="Price and payment links" id="price" foot="The price fills in when you send forms and goes on the agreement. The payment link never shows on the forms: send it yourself with “Text payment link” on their row.">
          {noLinks && <p className="notice notice-warn" style={{ marginTop: 0 }}>No payment links yet, so the “Text payment link” button won't show on people's rows.</p>}
          <PriceForm settings={settings} />
        </Panel>
        <Panel title="Challenge files" flush>
          <ul className="c-list">
            {CHALLENGE_FILES.map((x) => (
              <li key={x.url}>
                <a className="c-row" href={x.url} target="_blank" rel="noopener noreferrer">
                  <span className="c-row-main">
                    <span style={{ color: "var(--c-text-2)", fontSize: 14.5 }}>{x.label}</span>
                  </span>
                  <span className="c-chev" aria-hidden="true">›</span>
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
