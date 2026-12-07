/* eslint-disable @next/next/no-img-element */
import { site } from "@/content/site";
import AppTour from "./components/AppTour";
import ApplyForm from "./apply/ApplyForm";
import { sourceLabel } from "@/lib/application";
import Reveal from "./components/Reveal";
import Icon from "./components/Icon";
import Rich from "./components/Rich";

// Homepage: one goal — start the application, which sits right in the hero (no video).
// Order: hero (headline + proof + application) → sound familiar? → 3 pillars → client results → how it works
// → what you get → your coach → is this for you? → closing. Every button scrolls back up to the application (#apply).
// All text comes from content/site.ts.

function Cta({ label, note }: { label: string; note?: string }) {
  return (
    <div className="cta">
      <a href="#apply" className="btn-cta">
        {label} <span aria-hidden>→</span>
      </a>
      {note && <p className="cta-note">{note}</p>}
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="kicker">{children}</p>;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const { hero, pain, pillars, how, results, whatYouGet, about, fit, closing, applyCta } = site;

  return (
    <main className="home lp">
      <Reveal />

      {/* HERO: headline + proof on the left, the application on the right (stacked on phones) */}
      <section className="lp-hero hero-apply">
        <div className="lp-inner hero-grid">
          <div className="hero-copy">
            <p className="hero-eyebrow">{hero.eyebrow}</p>
            <h1 className="hero-title">
              <span className="line">{hero.headline[0]}</span>{" "}
              <span className="line"><span className="accent">{hero.headline[1]}</span> {hero.headline[2]}</span>
            </h1>
            {hero.sub && <p className="hero-sub"><Rich text={hero.sub} /></p>}
            <ul className="hero-proof">
              {hero.proof.map((p) => (
                <li key={p.big}><b>{p.big}</b><span>{p.small}</span></li>
              ))}
            </ul>
          </div>
          <div className="hero-form" id="apply">
            <ApplyForm source={sourceLabel(tag)} embedded />
            {hero.holiday && <p className="holiday">{hero.holiday}</p>}
          </div>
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

      {/* WHAT YOU GET */}
      <section className="lp-sec" id="included">
        <div className="lp-inner">
          <div className="sec-head reveal">
            <Eyebrow>{whatYouGet.eyebrow}</Eyebrow>
            <h2 className="sec-title"><Rich text={whatYouGet.headline} /></h2>
          </div>
          <div className="get">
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
            <div className="reveal">
              <AppTour screens={whatYouGet.appScreens} />
            </div>
          </div>
        </div>
      </section>

      {/* YOUR COACH */}
      <section className="lp-sec alt" id="about">
        <div className="lp-inner coach reveal">
          <img className="coach-photo" src={hero.photo} alt={site.coachName} loading="lazy" />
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
          <Cta label={applyCta} note={hero.note} />
          <p className="disclaimer">{closing.disclaimer}</p>
        </div>
      </section>

    </main>
  );
}
