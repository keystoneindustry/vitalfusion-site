import Link from "next/link";
import { requireClient } from "@/lib/auth";
import { firstName } from "@/lib/client-input";
import { bookingUrl, formatCallTime } from "@/lib/booking";
import { getResponse } from "@/lib/onboarding-data";
import { getSettings, videoEmbedUrl } from "@/lib/settings";
import { stepIndex } from "@/lib/onboarding";
import { checkinDay, cleanTicks, replyByDay, TICK_GROUPS, todayTasks } from "@/lib/start";
import TickList from "./TickList";
import { listResources } from "@/lib/resources";

export const metadata = { title: "Start here · Vital Fusion" };

/**
 * The client's start page: one screen that says what to do today, how the first two weeks go,
 * how check-ins work and how to reach Tyler. Day-to-day tracking happens in Trainerize.
 */
export default async function StartPage() {
  const { client } = await requireClient("/");
  const [settings, response, resources] = await Promise.all([getSettings(), getResponse(client.id).catch(() => null), listResources(true).catch(() => [])]);
  const name = firstName(client.full_name);
  const tasks = todayTasks(client.onboarding_step);
  const done = tasks.every((t) => t.state === "done");
  const left = tasks.filter((t) => t.state !== "done").length;
  const signed = stepIndex(client.onboarding_step) > stepIndex("agreement");
  const day = checkinDay(response?.answers);
  const ticks = cleanTicks(client.start_ticks);
  const setup = TICK_GROUPS[0];
  const kickoff = client.kickoff_at ? formatCallTime(client.kickoff_at, client.timezone) : null;
  const kickoffAhead = !!client.kickoff_at && Date.parse(client.kickoff_at) > Date.now();
  const callUrl = bookingUrl(settings.checkin_link, { name: client.full_name, email: client.email, clientId: client.id });
  const embed = settings.welcome_video_url ? videoEmbedUrl(settings.welcome_video_url) : null;

  return (
    <>
      <p className="eyebrow">Start here</p>
      <h1 className="h1">Welcome, {name} 👋</h1>
      <p className="lead">
        {done
          ? "You're set up. This page is your home base: how your coaching works and your documents."
          : "I'm excited to work with you. Do the 3 things below today. It takes about 15 minutes."}
      </p>

      {!done && embed && (
        <section className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="video">
            <iframe src={embed} title="Welcome from Tyler" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        </section>
      )}

      <section className="card card-accent">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="h2" style={{ margin: 0 }}>Today</h2>
          <span className="small muted">{done ? "3 of 3 done" : `${3 - left} of 3 done`}</span>
        </div>
        <ol className="today-list">
          {tasks.map((t, i) => {
            const body = (
              <>
                <span className={`today-num${t.state === "done" ? " done" : ""}`} aria-hidden="true">
                  {t.state === "done" ? "✓" : i + 1}
                </span>
                <span className="today-text">
                  <b>{t.title}</b>
                  <span className="small">{t.state === "done" ? "Done ✓" : t.state === "locked" ? `After step ${i} · ${t.time}` : `${t.why} · ${t.time}`}</span>
                </span>
                {t.state === "current" && (
                  <span className="chev" aria-hidden="true">
                    ›
                  </span>
                )}
              </>
            );
            return (
              <li key={t.id}>
                {t.state === "current" ? (
                  <Link href={t.path} className="today-row current">
                    {body}
                  </Link>
                ) : (
                  <div className={`today-row ${t.state}`}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
        {done ? (
          <p className="notice notice-good" style={{ margin: "4px 0 0" }}>
            <b>Day 1 done.</b>{" "}
            {kickoffAhead ? `I'll see you on your kickoff call: ${kickoff}.` : kickoff ? "Everything else happens in Trainerize." : "I'll see you on your kickoff call."}
          </p>
        ) : (
          <Link className="btn btn-wide" href={tasks.find((t) => t.state === "current")?.path ?? "/onboarding"}>
            {left === 3 ? "Start →" : "Continue →"}
          </Link>
        )}
      </section>

      <section className="card">
        <p className="eyebrow" style={{ marginBottom: 4 }}>{setup.when}</p>
        <h2 className="h2">Get set up in Trainerize</h2>
        <p className="coming" style={{ marginTop: 0 }}>
          Trainerize is the app you'll use every day: your workouts, meals, weigh-ins, habits and weekly check-ins.
        </p>
        <TickList items={setup.items} ticked={Object.keys(ticks)} doneMessage="You're ready for day 1." />
      </section>

      <section className="card">
        <h2 className="h2">Your first 2 weeks</h2>
        <ol className="timeline-steps">
          <li>
            <p className="tl-when">Before day 1</p>
            <h3>Finish onboarding</h3>
            <p>The 3 things at the top of this page, plus your starting photos.</p>
          </li>
          <li>
            <p className="tl-when">Days 1–4</p>
            <h3>Photo your meals</h3>
            <p>Snap a photo of everything you eat and drink, in Trainerize. Eat like you normally do. No counting, no weighing.</p>
          </li>
          <li>
            <p className="tl-when">{kickoff ? kickoff : "Around day 5"}</p>
            <h3>Kickoff call</h3>
            <p>We go over your meal plan and training plan together. Then your plan goes live in Trainerize.</p>
          </li>
          <li>
            <p className="tl-when">About a week later{day ? `, on a ${day}` : ""}</p>
            <h3>First check-in</h3>
            <p>Your check-in form and progress photos.</p>
          </li>
        </ol>
        <p className="small muted" style={{ margin: 0 }}>After that, I adjust your plan each week based on your check-ins.</p>
      </section>

      <section className="card">
        <h2 className="h2">How check-ins work</h2>
        <dl className="kv kv-wide" style={{ marginBottom: 14 }}>
          <dt>Your day</dt>
          <dd>{day ? <b>{day}</b> : "The day you pick in your onboarding form"}</dd>
          <dt>Where</dt>
          <dd>In Trainerize</dd>
          <dt>I reply</dt>
          <dd>{day ? `By the next day (${replyByDay(day)})` : "By the next day"}</dd>
        </dl>
        <ol className="steps">
          <li>Open your weekly check-in in Trainerize.</li>
          <li>Answer the questions. Be honest, especially about the tough parts. That's what I use to adjust your plan.</li>
          <li>Add your progress photos: front, side and back. Same spot, light and clothes every week.</li>
          <li>Submit. I'll review it and reply with any changes to your plan.</li>
        </ol>
        <p className="coming" style={{ margin: "0 0 12px" }}>
          <b>Want to talk it through?</b> After you submit, you can book a 1-on-1 call with me.
        </p>
        <a className="btn btn-ghost btn-wide" href={callUrl} target="_blank" rel="noopener noreferrer">
          📅 Book a 1-on-1 call
        </a>
      </section>

      <section className="card">
        <h2 className="h2">How to reach me</h2>
        <p className="coming" style={{ margin: 0 }}>
          Message me any time. You have 24/7 messaging access to me, so don't wait for your check-in if something comes up or you
          have a question.
        </p>
      </section>

      <h2 className="section-title">Your links</h2>
      <Link href="/guide" className="task-link">
        <span className="task-icon">📖</span>
        <span className="task-text">
          <b>How your coaching works</b>
          <span className="small">Meals, weigh-ins, photos and your shopping list</span>
        </span>
        <span className="chev" aria-hidden="true">›</span>
      </Link>
      {resources.length > 0 && (
        <Link href="/resources" className="task-link">
          <span className="task-icon">📚</span>
          <span className="task-text">
            <b>Resources</b>
            <span className="small">Guides and videos from me</span>
          </span>
          <span className="chev" aria-hidden="true">›</span>
        </Link>
      )}
      {signed && (
        <a href="/agreement" target="_blank" rel="noopener noreferrer" className="task-link">
          <span className="task-icon">📄</span>
          <span className="task-text">
            <b>Your signed agreement</b>
            <span className="small">Open the PDF</span>
          </span>
          <span className="chev" aria-hidden="true">›</span>
        </a>
      )}
    </>
  );
}
