/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { challenge as C } from "@/content/challenge";
import { site } from "@/content/site";
import { sourceLabel } from "@/lib/application";
import { hasStarted } from "@/lib/challenge";
import Icon from "../components/Icon";
import Reveal from "../components/Reveal";
import Rich from "../components/Rich";
import ChallengeForm from "./ChallengeForm";
import Countdown from "./Countdown";

// Landing page for the 90-Day Challenge ads. Reached by link only (not in the menu, not listed by search engines).
// All text is in content/challenge.ts. On January 4 it switches itself to the "already running, still join" wording.
export const metadata: Metadata = {
  title: "The 90-Day Challenge | Vital Fusion Coaching",
  description: "Lose fat and get lean in 90 days of 1:1 coaching. Training and nutrition built for you. Starts January 4.",
  robots: { index: false, follow: false },
  openGraph: { title: "The 90-Day Challenge", description: "90 days of 1:1 coaching to lose fat and get lean.", url: "https://vitalfusioncoaching.com/challenge" },
};

/** What happens on each of the 90 days (day 1 is a Monday): check-in every 7th day, a call every second week. */
const DAYS = Array.from({ length: 90 }, (_, i) => {
  const day = i + 1;
  return { day, kind: day % 14 === 10 ? "call" : day % 7 === 0 ? "checkin" : "day" };
});

export default async function ChallengePage({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const started = hasStarted();
  const now = started ? C.hero.after : C.hero.before;
  const results = [
    { name: site.results.featured.name, headline: site.results.featured.headline, image: site.results.featured.image, quote: site.results.featured.quote },
    ...site.results.cards.map((c) => ({ name: "", ...c })),
  ];
  const photos = site.story.photos.slice(1); // heavy → now

  return (
    <main className="home lp ch">
      <Reveal />
      <section className="ch-hero">
        <div className="ch-wrap ch-hero-grid">
          <div className="ch-hero-text">
            <p className="ch-kicker"><b>{C.name}</b><span>{now.kicker}</span></p>
            <h1>
              <span className="ch-h1-top">{C.hero.headline[0]} {C.hero.headline[1]}</span> <em>{C.hero.headline[2]}</em>
            </h1>
            <p className="ch-sub">{C.hero.sub}</p>
            {!started && <Countdown to={C.startsAt} />}
            <p className="ch-spots">{now.spots}</p>
          </div>
          <div id="signup" className="ch-form-slot">
            <ChallengeForm source={tag ? sourceLabel(tag) : C.name} started={started} smsTo={site.callBooked.confirmText.phone} />
          </div>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap reveal">
          <h2 className="sec-title"><Rich text={C.includes.title} /></h2>
          <ul className="ch-gets">
            {C.includes.items.map((i) => (
              <li key={i.title}>
                <span className="ch-icon"><Icon name={i.icon} size={24} /></span>
                <div><h3>{i.title}</h3><p>{i.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-narrow reveal">
          <h2 className="sec-title"><Rich text={C.calendar.title} /></h2>
          <div className="ch-days" role="img" aria-label="90 days: a checklist every day, a check-in every week and a 1:1 call every two weeks">
            {DAYS.map((d) => <i key={d.day} className={`is-${d.kind}`} />)}
          </div>
          <div className="ch-ends">
            <span>Day 1{!started && <b>{C.startLabel}</b>}</span>
            <span>Day 90{!started && <b>{C.endLabel}</b>}</span>
          </div>
          <ul className="ch-legend">
            <li><i className="is-day" />{C.calendar.legend.day}</li>
            <li><i className="is-checkin" />{C.calendar.legend.checkin}</li>
            <li><i className="is-call" />{C.calendar.legend.call}</li>
          </ul>
          <p className="ch-small">{C.calendar.note}</p>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-narrow reveal">
          <h2 className="sec-title"><Rich text={C.steps.title} /></h2>
          <ol className="ch-steps">
            {C.steps.items.map((s) => <li key={s.title}><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}
          </ol>
          <a href="#signup" className="btn-cta ch-mid">{C.closing.button}</a>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-story reveal">
          <div className="ch-photos">
            {photos.map((p) => (
              <figure key={p.src}><img src={p.src} alt={`Coach Tyler: ${p.label}`} loading="lazy" /><figcaption>{p.label}</figcaption></figure>
            ))}
          </div>
          <div>
            <h2 className="sec-title"><Rich text={C.story.title} /></h2>
            {C.story.paragraphs.map((t) => <p key={t}>{t}</p>)}
            <p className="ch-by"><b>{site.coachName}</b>{site.story.coachRole}</p>
          </div>
        </div>
      </section>

      <section className="ch-sec" id="results">
        <div className="ch-wrap story reveal">
          <h2 className="sec-title"><Rich text={C.results.title} /></h2>
          <div className="slider results-slider" aria-label="Client results">
            {results.map((r) => (
              <figure key={r.image} className="slide result-slide">
                <div className="result-graph"><img src={r.image} alt={`Client weigh-in chart: ${r.headline}`} loading="lazy" /></div>
                <figcaption><strong>{r.headline}</strong><span>“{r.quote}”</span><em>{r.name || "Coaching client"}</em></figcaption>
              </figure>
            ))}
          </div>
          <p className="ch-small">{C.results.note}</p>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-narrow reveal">
          <h2 className="sec-title"><Rich text={C.faq.title} /></h2>
          <div className="ch-faq">
            {C.faq.items.filter((f) => !started || !f.q.includes("January 4")).map((f) => (
              <details key={f.q}><summary>{f.q}<span aria-hidden>+</span></summary><p>{f.a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="ch-sec ch-close">
        <div className="ch-wrap ch-narrow reveal">
          <h2 className="sec-title"><Rich text={started ? C.closing.after : C.closing.title} /></h2>
          <a href="#signup" className="btn-cta">{C.closing.button}</a>
        </div>
      </section>
    </main>
  );
}
