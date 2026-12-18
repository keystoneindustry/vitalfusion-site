/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { site } from "@/content/site";
import { youTubeId } from "@/lib/email";
import Rich from "../components/Rich";

// Hidden page (not in the menu, not listed in search engines): shown right after someone books their
// strategy call on /book. What to do before the call, plus real client results.
// Copy: content/site.ts → callBooked. Add a video by pasting a YouTube link into callBooked.videoUrl.
export const metadata: Metadata = {
  title: "You're Booked | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

export default function CallBookedPage() {
  const c = site.callBooked;
  const { results } = site;
  const vid = c.videoUrl ? youTubeId(c.videoUrl) : null;
  const steps = c.steps.filter((s) => s.kind !== "video" || vid);
  const clientResults = [
    { name: results.featured.name, headline: results.featured.headline, image: results.featured.image, quote: results.featured.quote },
    ...results.cards.map((r) => ({ name: "", ...r })),
  ];

  return (
    <main className="home funnel">
      <div className="funnel-inner">
        <div className="funnel-check" aria-hidden>✓</div>
        <p className="hero-eyebrow"><span aria-hidden />{c.eyebrow}</p>
        <h1 className="funnel-title"><Rich text={c.headline} /></h1>
        <p className="funnel-sub">{c.sub}</p>

        {steps.map((s, i) => (
          <section key={s.title} className="funnel-step">
            <p className="step-pill">Step {i + 1} of {steps.length}</p>
            <h2>{s.title}</h2>
            {s.text && <p className="funnel-step-text">{s.text}</p>}
            {s.kind === "video" && vid && (
              <div className="video">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${vid}`}
                  title={s.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
            {s.list && (
              <ul className="funnel-ticks">
                {s.list.map((t) => (
                  <li key={t}><span aria-hidden>✓</span>{t}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <h2 className="funnel-h2">{c.resultsTitle}</h2>
      </div>
      <div className="lp-inner story">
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
        <p className="funnel-small">{c.disclaimer}</p>
      </div>
    </main>
  );
}
