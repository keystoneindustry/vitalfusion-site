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
import Faq from "./Faq";
import Guarantee from "./Guarantee";

// Landing page for the 90-Day Challenge ads. Reached by link only (not in the menu, not listed by search engines).
// All text is in content/challenge.ts. On January 4 it switches itself to the "already running, still join" wording.
export const metadata: Metadata = {
  title: "The 90-Day Challenge | Vital Fusion Coaching",
  description: "90 days of online 1:1 coaching for men and women who work full time and want to lose fat. Workouts and nutrition built for you. Starts January 4.",
  robots: { index: false, follow: false },
  openGraph: { title: "The 90-Day Challenge", description: "90 days of online 1:1 coaching to lose fat and get lean. For men and women who work full time.", url: "https://vitalfusioncoaching.com/challenge" },
};

type List = { title: string; items: readonly string[] };

/** Two short lists side by side (stacked on phones): what fits, and what doesn't. */
function YesNo({ yes, no }: { yes: List; no: List }) {
  return (
    <div className="ch-yn">
      {([["is-yes", "check", yes], ["is-no", "x", no]] as const).map(([cls, icon, l]) => (
        <div key={cls} className={cls}>
          <h3>{l.title}</h3>
          <ul>{l.items.map((t) => <li key={t}><Icon name={icon} size={20} /><span>{t}</span></li>)}</ul>
        </div>
      ))}
    </div>
  );
}

export default async function ChallengePage({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const started = hasStarted();
  const now = started ? C.hero.after : C.hero.before;
  const photos = site.story.photos.slice(1); // heavy → now

  return (
    <main className="home lp ch">
      <Reveal />
      <section className="ch-hero">
        <div className="ch-wrap ch-hero-grid">
          <div className="ch-hero-text">
            <p className="ch-kicker"><b>{C.name}</b><span>{C.hero.tag}</span></p>
            <h1>
              <span className="ch-h1-top">{C.hero.headline[0]} {C.hero.headline[1]}</span> <em>{C.hero.headline[2]}</em>
            </h1>
            <p className="ch-who"><Rich text={C.hero.who} /></p>
            <p className="ch-start">{now.kicker}</p>
            {!started && <Countdown to={C.startsAt} />}
            <p className="ch-spots">{now.spots}</p>
            <p className="ch-hero-guar"><Rich text={C.guarantee.hero} /> <a href="/terms#section-7" target="_blank" rel="noopener">{C.guarantee.heroLink}</a></p>
          </div>
          <div id="signup" className="ch-form-slot">
            <ChallengeForm source={tag ? sourceLabel(tag) : C.name} started={started} />
          </div>
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-mid-w reveal">
          <h2 className="sec-title"><Rich text={C.what.title} /></h2>
          <p className="ch-lead">{C.what.lead}</p>
          <YesNo yes={C.what.yes} no={C.what.no} />
        </div>
      </section>

      <section className="ch-sec">
        <div className="ch-wrap ch-mid-w reveal">
          <h2 className="sec-title"><Rich text={C.who.title} /></h2>
          <YesNo yes={C.who.yes} no={C.who.no} />
          <p className="ch-note">{C.who.note}</p>
          <a href="#signup" className="btn-cta ch-mid">{C.closing.button}</a>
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
          <div className="ch-rhythm">
            {!started && <p className="ch-end"><b>Day 1</b><span>{C.calendar.first}</span></p>}
            <dl>
              {C.calendar.rows.map((r) => (
                <div key={r.when}><dt>{r.when}</dt><dd><b>{r.title}</b>{r.text}</dd></div>
              ))}
            </dl>
            {!started && <p className="ch-end"><b>Day 90</b><span>{C.calendar.last}</span></p>}
          </div>
        </div>
      </section>

      <Guarantee />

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

      <section className="ch-sec">
        <div className="ch-wrap ch-narrow reveal">
          <h2 className="sec-title"><Rich text={C.faq.title} /></h2>
          <Faq items={C.faq.items.filter((f) => !started || !f.q.includes("January 4"))} />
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
