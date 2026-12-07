/* eslint-disable @next/next/no-img-element */
import { site } from "@/content/site";
import ApplyForm from "./apply/ApplyForm";
import { sourceLabel } from "@/lib/application";
import Rich from "./components/Rich";

// Homepage: deliberately simple. Two parts only:
// 1. Hero: headline + the application.
// 2. My story: 3 photos (skinny → 205 → now) in a swipe carousel, a few lines, client results carousel, button back up.
// All text comes from content/site.ts (hero + story).

export default async function Home({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const { hero, story, results } = site;
  const clientResults = [
    { name: results.featured.name, headline: results.featured.headline, image: results.featured.image, quote: results.featured.quote },
    ...results.cards.map((c) => ({ name: "", ...c })),
  ];
  const last = hero.headline[2];

  return (
    <main className="home lp">
      {/* HERO: headline and the application */}
      <section className="lp-hero hero-apply">
        <div className="lp-inner hero-simple">
          <p className="hero-eyebrow">{hero.line}</p>
          <h1 className="hero-title">
            <span className="line">{hero.headline[0]}</span>{" "}
            <span className="line"><span className="accent">{hero.headline[1]}</span>{last ? (/^[,.!?]/.test(last) ? "" : " ") + last : ""}</span>
          </h1>
          <div className="hero-form" id="apply">
            <ApplyForm source={sourceLabel(tag)} embedded />
          </div>
        </div>
      </section>

      {/* MY STORY: skinny → heavy → now (swipe on phones, 3 across on laptops) */}
      <section className="lp-sec alt" id="about">
        <div className="lp-inner story">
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
          </div>

          <h2 className="sec-title results-title"><Rich text={story.resultsTitle} /></h2>
          <div className="slider results-slider" aria-label="Client results">
            {clientResults.map((r) => (
              <figure key={r.image} className="slide result-slide card-lp">
                <img src={r.image} alt={`Client weigh-in chart: ${r.headline}`} loading="lazy" />
                <figcaption>
                  <strong>{r.name ? `${r.name} · ` : ""}{r.headline}</strong>
                  <span>“{r.quote}”</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="swipe-hint">Swipe →</p>

          <div className="cta">
            <a href="#apply" className="btn-cta">{story.button} <span aria-hidden>→</span></a>
          </div>
        </div>
      </section>
    </main>
  );
}
