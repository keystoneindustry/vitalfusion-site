import { requireClient } from "@/lib/auth";
import { bookingUrl, formatCallTime } from "@/lib/booking";
import { getResponse } from "@/lib/onboarding-data";
import { getSettings } from "@/lib/settings";
import { checkinDay, replyByDay } from "@/lib/start";

export const metadata = { title: "Check-ins · Vital Fusion" };

/**
 * The Check-ins tab: book the optional 1-on-1 call (Trainerize's check-in forms send clients here for it),
 * then how the weekly check-in works. The check-in itself is filled in in Trainerize.
 */
export default async function CheckInPage() {
  const { client } = await requireClient("/check-in");
  const [settings, response] = await Promise.all([getSettings(), getResponse(client.id).catch(() => null)]);
  const day = checkinDay(response?.answers);
  const callUrl = bookingUrl(settings.checkin_link, { name: client.full_name, email: client.email, clientId: client.id });
  const nextCall = client.next_call_at && Date.parse(client.next_call_at) > Date.now() ? formatCallTime(client.next_call_at, client.timezone) : null;

  return (
    <>
      <p className="eyebrow">Every week</p>
      <h1 className="h1">Your weekly check-in</h1>
      <p className="lead">Once a week you tell me how your week went. It's how I keep your plan working for you.</p>

      <section className="card card-accent">
        <h2 className="h2">📅 Book a 1-on-1 call</h2>
        {nextCall ? (
          <p className="notice notice-good" style={{ marginTop: 0 }}>
            <b>Your next call:</b> {nextCall}. The link is in your calendar invite.
          </p>
        ) : (
          <p className="coming" style={{ marginTop: 0 }}>
            Sent your check-in and want to talk it through? Pick a time with me. It's optional, and it's here every week.
          </p>
        )}
        <a className="btn btn-wide" href={callUrl} target="_blank" rel="noopener noreferrer">
          {nextCall ? "Book another time" : "Pick a time →"}
        </a>
        <p className="muted small" style={{ margin: "12px 0 0" }}>Opens my booking page with your name and email filled in.</p>
      </section>

      <section className="card">
        <h2 className="h2">The basics</h2>
        <dl className="kv kv-wide">
          <dt>Your day</dt>
          <dd>{day ? <b>Every {day}</b> : "The day you pick in your onboarding form"}</dd>
          <dt>Where</dt>
          <dd>In Trainerize. It shows up there on your check-in day.</dd>
          <dt>How long</dt>
          <dd>About 10 minutes, first thing in the morning</dd>
          <dt>I reply</dt>
          <dd>{day ? `By the next day (${replyByDay(day)})` : "By the next day"}</dd>
        </dl>
      </section>

      <section className="card">
        <h2 className="h2">How to do it</h2>
        <ol className="timeline-steps">
          <li>
            <h3>Open your check-in</h3>
            <p>It's in Trainerize on your check-in day.</p>
          </li>
          <li>
            <h3>Answer the questions</h3>
            <p>Be honest, especially about the tough parts. That's what I use to adjust your plan.</p>
          </li>
          <li>
            <h3>Add your progress photos</h3>
            <p>Front, side and back. Same spot, light and clothes every week.</p>
          </li>
          <li>
            <h3>Submit</h3>
            <p>I'll review it and reply with any changes to your plan.</p>
          </li>
          <li>
            <h3>Optional: book a call</h3>
            <p>Come back to this tab and pick a time with the button at the top.</p>
          </li>
        </ol>
      </section>

      <section className="card">
        <h2 className="h2">Your first two check-ins</h2>
        <p className="coming" style={{ margin: 0 }}>
          Weeks 1 and 2 have their own shorter check-ins, so I can make sure the plan fits your life before we settle into the
          regular weekly one.
        </p>
      </section>

      <section className="card">
        <h2 className="h2">Between check-ins</h2>
        <p className="coming" style={{ margin: 0 }}>
          Don't wait for your check-in day if something comes up. Text me any time on my personal number.
        </p>
      </section>
    </>
  );
}
