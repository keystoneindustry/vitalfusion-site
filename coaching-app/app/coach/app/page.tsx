import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { describeEvent, listClients, type ClientEvent, type ClientRow } from "@/lib/clients";
import { firstName, stageLabel } from "@/lib/client-input";
import { formatDate, timeAgo, todayIn } from "@/lib/dates";
import { formatCallTime } from "@/lib/booking";
import { coachFlags } from "@/lib/coach-flags";
import { checklist } from "@/lib/onboarding";
import { checkinDay, cleanTicks, groupDone, TICK_GROUPS } from "@/lib/start";
import { db } from "@/lib/supabase";
import TrainerizeTick from "./TrainerizeTick";

export const metadata = { title: "Coaching app · Vital Fusion Coach" };

const STEP_SHORT: Record<string, string> = { agreement: "Agreement", questions: "Form", kickoff: "Kickoff" };

/** Coaching app dashboard: every client's way through setup (agreement → form → kickoff → Trainerize) and what needs Tyler. */
export default async function CoachingOverview() {
  await requireCoach("/coach/app");
  const today = todayIn();
  const [clients, events, responses] = await Promise.all([
    listClients(),
    db<ClientEvent[]>(`client_events?select=*&order=created_at.desc&limit=12`),
    db<{ client_id: string; answers: unknown; submitted_at: string | null }[]>(`onboarding_responses?select=client_id,answers,submitted_at`).catch(() => []),
  ]);
  const current = clients.filter((c) => c.stage !== "finished");
  const flags = coachFlags(current, today);
  const name = new Map(clients.map((c) => [c.id, c.full_name]));
  const answers = new Map(responses.map((r) => [r.client_id, r.answers]));

  const settingUp = current.filter((c) => c.onboarding_step !== "done");
  const upcoming = current
    .filter((c): c is ClientRow & { kickoff_at: string } => !!c.kickoff_at && Date.parse(c.kickoff_at) > Date.now())
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
  // Newest first, people still setting up on top.
  const rows = [...current].sort((a, b) => Number(a.onboarding_step === "done") - Number(b.onboarding_step === "done") || b.created_at.localeCompare(a.created_at));
  const recent = events.filter((e) => Date.now() - Date.parse(e.created_at) < 7 * 24 * 3600 * 1000).slice(0, 8);
  const setup = TICK_GROUPS[0];

  return (
    <>
      <p className="eyebrow">{formatDate(today)}</p>
      <div className="row-between" style={{ marginBottom: 14 }}>
        <h1 className="h1" style={{ margin: 0 }}>Coaching app</h1>
        <Link className="btn btn-sm" href="/coach/clients/new">
          + Add client
        </Link>
      </div>

      <div className="stat-row stat-row-4">
        <Link href="/coach/clients" className="stat stat-link">
          <b>{current.length}</b>
          <span>client{current.length === 1 ? "" : "s"}</span>
        </Link>
        <div className="stat">
          <b>{settingUp.length}</b>
          <span>setting up</span>
        </div>
        <div className="stat">
          <b>{upcoming.length}</b>
          <span>kickoff{upcoming.length === 1 ? "" : "s"} ahead</span>
        </div>
        <a href="#todo" className={`stat stat-link${flags.length ? " stat-warn" : ""}`}>
          <b>{flags.length}</b>
          <span>to do</span>
        </a>
      </div>

      <div className="detail-grid">
        <div>
          <section className="card card-accent" id="todo">
            <h2 className="h2">Needs you</h2>
            {flags.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>Nothing right now ✓</p>
            ) : (
              <ul className="flags">
                {flags.map((f, i) => (
                  <li key={`${f.id}-${i}`}>
                    <Link href={f.href ?? `/coach/clients/${f.id}`}>{f.text}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="h2">Client setup</h2>
            {rows.length === 0 ? (
              <>
                <p className="muted" style={{ marginTop: 0 }}>
                  No clients yet. When someone signs up: add them in Trainerize first, then add them here. They get one link to
                  sign their agreement, fill in the onboarding form and book their kickoff call.
                </p>
                <Link className="btn btn-wide" href="/coach/clients/new">
                  + Add your first client
                </Link>
              </>
            ) : (
              <ul className="setup-list">
                {rows.map((c) => {
                  const steps = checklist(c.onboarding_step);
                  const day = checkinDay(answers.get(c.id));
                  const ticked = groupDone(setup, cleanTicks(c.start_ticks));
                  const opened = c.last_seen_at ? `Opened ${timeAgo(c.last_seen_at)}` : c.invited_at ? "Hasn't opened the invite" : "Not invited yet";
                  return (
                    <li key={c.id}>
                      <div className="row-between">
                        <Link href={`/coach/clients/${c.id}`} className="setup-name">
                          {c.full_name}
                        </Link>
                        <span className={`pill pill-${c.stage}`}>{stageLabel(c.stage)}</span>
                      </div>
                      <div className="setup-steps">
                        {steps.map((s) => (
                          <span key={s.id} className={`today-chip ${s.state === "done" ? "done" : s.state === "current" ? "due" : ""}`}>
                            {s.state === "done" ? "✓ " : ""}
                            {STEP_SHORT[s.id] ?? s.label}
                          </span>
                        ))}
                      </div>
                      <p className="setup-meta">
                        {c.kickoff_at ? `Kickoff ${formatCallTime(c.kickoff_at)}` : "No kickoff booked"}
                        {" · "}
                        {day ? `Check-ins on ${day}s` : "No check-in day yet"}
                        <br />
                        Their Trainerize checklist: {ticked} of {setup.items.length} · {opened}
                      </p>
                      <TrainerizeTick id={c.id} on={!!c.in_trainerize} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div>
          {upcoming.length > 0 && (
            <section className="card">
              <h2 className="h2">📞 Kickoff calls coming up</h2>
              <ul className="flags">
                {upcoming.map((c) => (
                  <li key={c.id}>
                    <Link href={`/coach/clients/${c.id}`}>
                      <b>{formatCallTime(c.kickoff_at)}</b> · {c.full_name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <h2 className="h2">Recent activity</h2>
            {recent.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>Nothing in the last week.</p>
            ) : (
              <ul className="timeline">
                {recent.map((e) => (
                  <li key={e.id}>
                    <Link href={`/coach/clients/${e.client_id}`}>
                      <b>{firstName(name.get(e.client_id) ?? "Client")}</b>: {describeEvent(e)}
                    </Link>
                    <time dateTime={e.created_at}>{timeAgo(e.created_at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2 className="h2">New client, step by step</h2>
            <ol className="steps">
              <li>Add them in Trainerize. It emails them the download link.</li>
              <li>Add them here. They get their start page link by email.</li>
              <li>They sign, fill in the form and book their kickoff call. You get an email at each step.</li>
              <li>Build their plan in Trainerize before the call.</li>
            </ol>
            <div className="grid-2">
              <Link className="btn btn-ghost" href="/coach/resources">
                Resources
              </Link>
              <Link className="btn btn-ghost" href="/coach/settings">
                Settings
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
