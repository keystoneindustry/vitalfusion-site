/* eslint-disable @next/next/no-img-element */
import { site } from "@/content/site";
import ApplyForm from "./apply/ApplyForm";
import { sourceLabel } from "@/lib/application";
import Rich from "./components/Rich";
import Reveal from "./components/Reveal";
import ApplyGate from "./components/ApplyGate";

// Homepage: deliberately simple, and built as one continuous page (no boxes or dividing lines between parts).
// 1. Headline, one line of what's included, and one button. Tapping it opens the application right there (ApplyGate).
// 2. "Sound familiar?" (pain points) and "Built around your work week" (familiar + workWeek).
// 3. My story: 3 photos (skinny → 205 → now) in a swipe carousel, then a few lines from Tyler.
// 4. Client results carousel, then the closing line with the button back up to the application.
// Parts fade in as you scroll (Reveal).
// All text comes from content/site.ts (hero + story).

export default async function Home({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const { hero, familiar, workWeek, story, results } = site;
  const clientResults = [
    { name: results.featured.name, headline: results.featured.headline, image: results.featured.image, quote: results.featured.quote },
    ...results.cards.map((c) => ({ name: "", ...c })),
  ];
  const last = hero.headline[2];

  return (
    <main className="home lp">
      <Reveal />
      {/* HERO: headline and the application */}
      <section className="lp-hero hero-apply">
        <div className="lp-inner hero-simple">
          <p className="hero-eyebrow"><span aria-hidden />{hero.line}</p>
          <h1 className="hero-title">
            <span className="line">{hero.headline[0]}</span>{" "}
            <span className="line"><span className="accent">{hero.headline[1]}</span>{last ? (/^[,.!?]/.test(last) ? "" : " ") + last : ""}</span>
          </h1>
          <p className="hero-chips">
            {hero.chips.join("  ·  ")}
            {hero.chipsLine2 && <span className="chips-line2">{hero.chipsLine2}</span>}
          </p>
          <ApplyGate button={hero.startButton} note={hero.startNote}>
            <ApplyForm source={sourceLabel(tag)} embedded />
          </ApplyGate>
        </div>
      </section>

      {/* SOUND FAMILIAR? then what a week looks like */}
      <section className="lp-sec">
        <div className="lp-inner story reveal">
          <h2 className="sec-title"><Rich text={familiar.title} /></h2>
          <ul className="fam-list">
            {familiar.items.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p className="fam-close"><Rich text={familiar.closing} /></p>
        </div>
      </section>
      <section className="lp-sec">
        <div className="lp-inner story reveal">
          <h2 className="sec-title"><Rich text={workWeek.title} /></h2>
          <dl className="week-list">
            {workWeek.items.map((w) => <div key={w.label}><dt>{w.label}</dt><dd>{w.text}</dd></div>)}
          </dl>
        </div>
      </section>

      {/* MY STORY: skinny → heavy → now (swipe on phones, 3 across on laptops) */}
      <section className="lp-sec" id="about">
        <div className="lp-inner story reveal">
          <h2 className="sec-title"><Rich text={story.headline} /></h2>

          <div className="slider story-photos" aria-label="Coach Tyler's transformation">
            {story.photos.map((p, i) => (
              <figure key={p.label} className="slide story-photo">
                <img src={p.src} alt={`Coach Tyler: ${p.label}`} loading={i ? "lazy" : undefined} />
                <figcaption>{p.label}</figcaption>
              </figure>
            ))}
          </div>
          <p className="swipe-hint">Swipe →</p>

          <div className="story-text">
            {story.paragraphs.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <div className="story-by">
              <img src={story.photos[story.photos.length - 1].src} alt="" loading="lazy" />
              <div><b>{site.coachName}</b><span>{story.coachRole}</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* CLIENT RESULTS + closing button */}
      <section className="lp-sec" id="results">
        <div className="lp-inner story reveal">
          <h2 className="sec-title results-title"><Rich text={story.resultsTitle} /></h2>
          <div className="slider results-slider" aria-label="Client results">
            {clientResults.map((r) => (
              <figure key={r.image} className="slide result-slide">
                <div className="result-graph"><img src={r.image} alt={`Client weigh-in chart: ${r.headline}`} loading="lazy" /></div>
                <figcaption>
                  <strong>{r.headline}</strong>
                  <span>“{r.quote}”</span>
                  <em>{r.name || "Coaching client"}</em>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="swipe-hint">Swipe →</p>

          <div className="closing-panel reveal">
            <h2 className="sec-title"><Rich text={story.closing} /></h2>
            <p>{hero.headline[0]} {hero.headline[1]}</p>
            <a href="#apply" className="btn-cta">{story.button} <span aria-hidden>→</span></a>
          </div>
        </div>
      </section>
    </main>
  );
}
