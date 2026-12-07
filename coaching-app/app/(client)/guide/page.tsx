import Link from "next/link";
import { requireClient } from "@/lib/auth";
import { getResponse } from "@/lib/onboarding-data";
import { checkinDay, cleanTicks, TICK_GROUPS } from "@/lib/start";
import TickList from "../TickList";

export const metadata = { title: "How your coaching works · Vital Fusion" };

const SECTIONS = [
  ["meals", "Logging your meals"],
  ["routine", "Your daily routine"],
  ["together", "Your part, my part"],
  ["weigh-in", "How to weigh in"],
  ["photos", "Progress photos"],
  ["shopping", "Shopping list"],
  ["checklist", "Checklist"],
] as const;

/** Tyler's "How your coaching works" guide as a page: meals, routine, weigh-ins, photos, shopping list, checklist. */
export default async function GuidePage() {
  const { client } = await requireClient("/guide");
  const response = await getResponse(client.id).catch(() => null);
  const day = checkinDay(response?.answers);
  const ticks = Object.keys(cleanTicks(client.start_ticks));

  return (
    <>
      <p className="small" style={{ margin: "0 0 8px" }}>
        <Link href="/resources">← Resources</Link>
      </p>
      <p className="eyebrow">Start here</p>
      <h1 className="h1">How your coaching works</h1>
      <p className="lead">Your first two weeks, your daily routine, and how to do your weigh-ins and photos.</p>

      <nav className="jump" aria-label="On this page">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>

      <section className="card" id="meals">
        <p className="eyebrow" style={{ marginBottom: 4 }}>Days 1–4</p>
        <h2 className="h2">Logging your meals</h2>
        <p className="coming" style={{ marginTop: 0 }}>For your first 4 days, you'll take a photo of everything you eat. That's it.</p>
        <dl className="kv kv-wide">
          <dt>Why</dt>
          <dd>It shows me how you really eat, so I can build a plan around the foods you like and your schedule.</dd>
          <dt>What</dt>
          <dd>Every meal, snack and drink. Coffee, soda and alcohol count too.</dd>
          <dt>How</dt>
          <dd>Eat like you normally do. Don't change anything yet. There are no wrong answers.</dd>
          <dt>Where</dt>
          <dd>In Trainerize. Snap the photo before you eat.</dd>
        </dl>
        <p className="notice notice-good" style={{ margin: "14px 0 0" }}>
          <b>No counting, no weighing.</b> Just snap the photo. I'll do the rest.
        </p>
        <p className="small muted" style={{ margin: "10px 0 0" }}>After your kickoff call, your meal plan shows up in Trainerize.</p>
      </section>

      <section className="card" id="routine">
        <h2 className="h2">Your daily routine</h2>
        <p className="coming" style={{ marginTop: 0 }}>Open Trainerize every day. It tells you exactly what to do that day.</p>
        <ul className="routine">
          <li>
            <span className="routine-when">Every day</span>
            <b>Weigh in</b>
            <span>Record your weight in Trainerize and tick off your daily habits. You'll get a reminder.</span>
          </li>
          <li>
            <span className="routine-when">Workout days</span>
            <b>Train</b>
            <span>Your sessions are in Trainerize once your plan goes live.</span>
          </li>
          <li>
            <span className="routine-when">{day ? `Every ${day}` : "Check-in day"}</span>
            <b>Weekly check-in</b>
            <span>{day ? "Your check-in day." : "The day you chose in onboarding."} Complete the check-in form and submit your photos.</span>
          </li>
        </ul>
        <p className="small muted" style={{ margin: "12px 0 0" }}>
          Want a 1-on-1 call? After your weekly check-in, you can book one from the <Link href="/check-in">Check-ins tab</Link>.
        </p>
      </section>

      <section className="card" id="together">
        <h2 className="h2">Your part, my part</h2>
        <p className="coming" style={{ marginTop: 0 }}>You don't have to be perfect. You just have to keep showing up.</p>
        <div className="parts">
          <div>
            <h3>Your part</h3>
            <ul>
              <li>Open Trainerize every day</li>
              <li>Complete your weigh-in and daily habits</li>
              <li>Send your weekly check-in with progress photos</li>
              <li>Be honest, especially about tough weeks</li>
            </ul>
          </div>
          <div>
            <h3>My part</h3>
            <ul>
              <li>Build your meal plan and training plan</li>
              <li>Review every check-in and reply by the next day</li>
              <li>Adjust your plan as you progress</li>
              <li>Give you straight answers to your questions</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="card" id="weigh-in">
        <h2 className="h2">How to weigh in</h2>
        <p className="coming" style={{ marginTop: 0 }}>Every day. Same way every time.</p>
        <ol className="steps">
          <li>First thing in the morning, after the bathroom</li>
          <li>Before you eat or drink anything</li>
          <li>Same scale, on a hard, flat floor</li>
          <li>Same clothes every time, or none</li>
          <li>Record it in Trainerize right away</li>
        </ol>
        <h3 className="h3">Watch the trend, not the day</h3>
        <p className="coming" style={{ marginTop: 0 }}>
          Your weight can jump a few pounds from salt, carbs, a hard workout, poor sleep or your menstrual cycle. That's water, not
          fat.
        </p>
        <p className="notice notice-warn" style={{ margin: 0 }}>
          <b>Remember:</b> a high number after a good day is normal. Don't cut food to fix it. Stick to the plan.
        </p>
        <p className="small muted" style={{ margin: "10px 0 0" }}>General information, not medical advice.</p>
      </section>

      <section className="card" id="photos">
        <h2 className="h2">Progress photos: same photo, every time</h2>
        <p className="coming" style={{ marginTop: 0 }}>
          Photos catch changes the scale misses, but only if every set is taken the same way. Take your first set when you get set
          up. After that, send them with your weekly check-in.
        </p>
        <dl className="kv kv-wide">
          <dt>Front</dt>
          <dd>Face the camera, arms slightly out</dd>
          <dt>Side</dt>
          <dd>Right side to the camera, stand tall</dd>
          <dt>Back</dt>
          <dd>Face the wall, same stance as front</dd>
        </dl>
        <ol className="steps" style={{ marginTop: 14 }}>
          <li>Same time: morning, before you eat, after your weigh-in</li>
          <li>Same spot: a plain wall, nothing behind you</li>
          <li>Same light: face a window or bright light</li>
          <li>Same clothes: fitted workout clothes (anything you'd feel comfortable wearing at the beach)</li>
          <li>Same camera: phone at waist height, 6–8 feet away, with the timer</li>
        </ol>
        <p className="notice notice-good" style={{ margin: 0 }}>
          <b>Relaxed and natural.</b> Don't flex or suck in. Your photos are private: only you and I can see them.
        </p>
      </section>

      <section className="card" id="shopping">
        <h2 className="h2">Starter shopping list</h2>
        <p className="coming" style={{ marginTop: 0 }}>You don't need much. The first 4 do most of the work.</p>
        <h3 className="h3">Must-haves</h3>
        <p className="small muted" style={{ margin: "0 0 8px" }}>Get these before your plan goes live.</p>
        <ul className="shop">
          <li><b>Digital food scale</b><span>Weighs in grams. The best tool for accurate tracking.</span></li>
          <li><b>Digital bathroom scale</b><span>For your weigh-ins.</span></li>
          <li><b>Meal-prep containers</b><span>10–15 with lids. Glass reheats best.</span></li>
          <li><b>A protein you like</b><span>Powder or ready-to-drink shakes in a flavor you enjoy.</span></li>
        </ul>
        <h3 className="h3">Nice to have</h3>
        <p className="small muted" style={{ margin: "0 0 8px" }}>Pick up when you can.</p>
        <ul className="shop">
          <li><b>Shaker bottle</b><span>For shakes at home, work or the gym.</span></li>
          <li><b>Water bottle</b><span>A big refillable one.</span></li>
          <li><b>Meat thermometer</b><span>Cook meat to a safe temp.</span></li>
          <li><b>Measuring cups and spoons</b><span>For oils and sauces.</span></li>
          <li><b>Sheet pans and parchment</b><span>For cooking in batches.</span></li>
          <li><b>Rice cooker</b><span>Hands-off rice for the week.</span></li>
        </ul>
        <p className="small muted" style={{ margin: "10px 0 0" }}>Basic scales are all you need. No need for expensive smart scales.</p>
      </section>

      <section className="card card-accent" id="checklist">
        <h2 className="h2">Your start-strong checklist</h2>
        <p className="coming" style={{ marginTop: 0 }}>Tick these off over your first two weeks.</p>
        {TICK_GROUPS.map((g) => (
          <div key={g.id} className="tick-group">
            <p className="eyebrow" style={{ marginBottom: 2 }}>{g.when}</p>
            <h3 className="h3" style={{ marginTop: 0 }}>{g.title}</h3>
            <TickList items={g.items.map(({ key, label }) => ({ key, label }))} ticked={ticks} />
          </div>
        ))}
        <p className="coming" style={{ margin: "14px 0 0" }}>
          <b>You've got this.</b> Show up, be honest, and let the plan do the work. I'll handle the rest.
        </p>
      </section>
    </>
  );
}
