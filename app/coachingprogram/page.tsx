/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { site } from "@/content/site";
import VideoHero from "../components/VideoHero";
import Reveal from "../components/Reveal";
import Icon from "../components/Icon";
import Rich from "../components/Rich";
import ApplyLink from "../components/ApplyLink";
import PixelLoader from "../components/PixelLoader";

// /coachingprogram: the video page (the homepage until Dec 7, 2026), brought back Dec 17, 2026 as a hidden page
// for email buttons ("See how 1:1 coaching works"). Not in the menu, not listed in search engines.
// Order: video hero → sound familiar? → 3 pillars → how it works → client results → what you get
// → your coach → is this for you? → closing. Top text comes from content/site.ts → coachingProgram;
// the sections below use the same copy blocks they always did (pain, pillars, how, results, …).

export const metadata: Metadata = {
  title: "How 1:1 Coaching Works | Vital Fusion Coaching",
  description: "Watch how Vital Fusion 1:1 coaching works, then apply.",
  robots: { index: false, follow: false },
};

function Cta({ label, note }: { label: string; note?: string }) {
  return (
    <div className="cta">
      <ApplyLink className="btn-cta" base="/coachingprogram/apply">
        {label} <span aria-hidden>→</span>
      </ApplyLink>
      {note && <p className="cta-note">{note}</p>}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="kicker">{children}</p>;
}

export default function CoachingProgram() {
  const { coachingProgram: hero, video, pain, pillars, how, results, whatYouGet, about, fit, closing, applyCta } = site;

  const ny = hero.newYear.left > 0 ? hero.newYear : null;
  const people = hero.newYear.left === 1 ? "person" : `${hero.newYear.left} people`;
  const fill = (t: string) => t.replace("{n}", people);

  return (
    <main className="lp vsl-page">
      <Reveal />
      <PixelLoader />

      {/* HERO */}
      <section className="lp-hero">
        <div className="lp-inner narrow">
          {ny && <a className="ny-strip" href="#new-year">{fill(ny.strip)} <span aria-hidden>↓</span></a>}
          <p className="hero-eyebrow">{hero.eyebrow}</p>
          <h1 className="hero-title">
            <span className="line">{hero.headline[0]}</span>{" "}
            <span className="line"><span className="accent">{hero.headline[1]}</span> {hero.headline[2]}</span>
          </h1>
          {hero.sub && <p className="hero-sub"><Rich text={hero.sub} /></p>}
          <VideoHero {...video} />
          <div id="hero-form">
            <Cta label={hero.button} note={hero.note} />
          </div>
          {ny && (
            <aside className="ny-card" id="new-year">
              <p className="ny-kicker">{ny.kicker}</p>
              <h2 className="ny-title"><Rich text={ny.title} /></h2>
              <p><Rich text={fill(ny.text)} /></p>
              <p className="ny-foot">{ny.foot}</p>
            </aside>
          )}
        </div>
      </section>

      {/* SOUND FAMILIAR? */}
      <section className="lp-sec" id="pain">
        <div className="lp-inner narrow">
          <div className="sec-head reveal">
            <Eyebrow>{pain.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={pain.headline} /></h2>
          </div>
          <div className="fit-card card-lp reveal">
            <ul>
              {pain.items.map((t) => (
                <li key={t}><span className="mark no"><Icon name="x" size={16} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <p className="pillars-close reveal">{pain.closing}</p>
        </div>
      </section>

      {/* 3 PILLARS */}
      <section className="lp-sec alt" id="pillars">
        <div className="lp-inner">
          <div className="sec-head reveal">
            <Eyebrow>{pillars.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={pillars.headline} /></h2>
            <p className="sec-sub">{pillars.sub}</p>
          </div>
          <div className="pillars">
            {pillars.items.map((p) => (
              <article key={p.title} className="pillar card-lp reveal">
                <div className="pillar-top">
                  <span className="icon-tile"><Icon name={p.icon} /></span>
                  <span className="pillar-label">{p.label}</span>
                </div>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
          <p className="pillars-close reveal">{pillars.closing}</p>
          <Cta label={applyCta} />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="lp-sec" id="how">
        <div className="lp-inner narrow">
          <div className="sec-head reveal">
            <Eyebrow>{how.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={how.headline} /></h2>
          </div>
          <ol className="steps">
            {how.steps.map((s, i) => (
              <li key={s.title} className="how-step card-lp reveal">
                <span className="step-num">{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CLIENT RESULTS */}
      <section className="lp-sec alt" id="results">
        <div className="lp-inner">
          <div className="sec-head reveal">
            <Eyebrow>{results.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={results.headline} /></h2>
          </div>

          <article className="feature card-lp reveal">
            <img src={results.featured.image} alt={`${results.featured.name}'s weigh-in chart`} loading="lazy" />
            <div className="feature-body">
              <span className="result-tag">{results.featured.name} · {results.featured.headline}</span>
              <blockquote>“{results.featured.quote}”</blockquote>
              <ul className="ticks">
                {results.featured.points.map((p) => (
                  <li key={p}><Icon name="check" size={18} /> {p}</li>
                ))}
              </ul>
            </div>
          </article>

          <div className="quotes">
            {results.cards.map((c) => (
              <figure key={c.image} className="quote card-lp reveal">
                <img src={c.image} alt={`Client weigh-in chart: ${c.headline}`} loading="lazy" />
                <figcaption>
                  <strong>{c.headline}</strong>
                  <span>“{c.quote}”</span>
                  <em>— Vital Fusion client</em>
                </figcaption>
              </figure>
            ))}
          </div>
          <Cta label={applyCta} />
        </div>
      </section>

      {/* WHAT YOU GET */}
      <section className="lp-sec" id="included">
        <div className="lp-inner">
          <div className="sec-head reveal">
            <Eyebrow>{whatYouGet.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={whatYouGet.headline} /></h2>
          </div>
          <div className="get get-solo">
            <ul className="get-list">
              {whatYouGet.items.map((g) => (
                <li key={g.title} className="card-lp reveal">
                  <span className="icon-tile"><Icon name={g.icon} /></span>
                  <div>
                    <h3>{g.title}</h3>
                    <p>{g.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* YOUR COACH */}
      <section className="lp-sec alt" id="about">
        <div className="lp-inner coach reveal">
          <img className="coach-photo" src={site.hero.photo} alt={site.coachName} loading="lazy" />
          <div>
            <Eyebrow>{about.eyebrow}</Eyebrow>
            <h2 className="sec-title left">{about.headline}</h2>
            <p className="coach-name">{site.coachName}</p>
            {about.paragraphs.map((p) => (
              <p key={p} className="coach-text">{p}</p>
            ))}
            <div className="creds">
              {about.credentials.map((c) => (
                <span key={c} className="cred"><Icon name="check" size={16} /> {c}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* IS THIS FOR YOU? */}
      <section className="lp-sec" id="fit">
        <div className="lp-inner fit">
          <div className="fit-card card-lp reveal">
            <h2 className="fit-title"><Rich text={fit.yesTitle} /></h2>
            <ul>
              {fit.yes.map((t) => (
                <li key={t}><span className="mark yes"><Icon name="check" size={18} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="fit-card card-lp reveal">
            <h2 className="fit-title"><Rich text={fit.noTitle} /></h2>
            <ul>
              {fit.no.map((t) => (
                <li key={t}><span className="mark no"><Icon name="x" size={16} /></span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="lp-final">
        <div className="lp-inner narrow reveal">
          <h2 className="final-title"><Rich text={closing.headline} /></h2>
          <p className="sec-sub">{closing.sub}</p>
          {ny && <p className="ny-closing">{fill(ny.closing)}</p>}
          <Cta label={applyCta} note={hero.note} />
          <p className="disclaimer">{closing.disclaimer}</p>
        </div>
      </section>

    </main>
  );
}
