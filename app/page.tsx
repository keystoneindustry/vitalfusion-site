/* eslint-disable @next/next/no-img-element */
import { site } from "@/content/site";
import ApplyForm from "./apply/ApplyForm";
import { sourceLabel } from "@/lib/application";
import Icon from "./components/Icon";
import Rich from "./components/Rich";

// Homepage: deliberately simple. Two parts only:
// 1. Hero: headline + the application.
// 2. My story: 3 photos (skinny → 215 → now), a few lines, what's included, and a button back up to the application.
// All text comes from content/site.ts (hero + story).

export default async function Home({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  const { hero, story } = site;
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
          <p className="hero-proof-line">{hero.proofLine}</p>
        </div>
      </section>

      {/* MY STORY: skinny → heavy → now */}
      <section className="lp-sec alt" id="about">
        <div className="lp-inner story">
          <div className="sec-head">
            <p className="kicker">{story.eyebrow}</p>
            <h2 className="sec-title"><Rich text={story.headline} /></h2>
          </div>

          <div className="story-photos">
            {story.photos.map((p) => (
              <figure key={p.label} className="story-photo">
                {p.src ? (
                  <img src={p.src} alt={`Coach Tyler: ${p.label}`} loading="lazy" />
                ) : (
                  <div className="story-photo-empty">Photo coming soon</div>
                )}
                <figcaption>{p.label}</figcaption>
              </figure>
            ))}
          </div>

          <div className="story-text">
            {story.paragraphs.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <p className="story-sign">— {site.coachName}</p>
          </div>

          <ul className="story-included">
            {story.included.map((t) => (
              <li key={t}><Icon name="check" size={18} /> {t}</li>
            ))}
          </ul>

          <div className="cta">
            <a href="#apply" className="btn-cta">{story.button} <span aria-hidden>→</span></a>
          </div>
        </div>
      </section>
    </main>
  );
}
