/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { videoFunnelOn } from "@/lib/video-funnel";
import { site } from "@/content/site";
import Rich from "../components/Rich";

// Hidden page (not in the menu, not listed in search engines): shown right after someone books their
// strategy call on /book. Four steps (watch the video, add the call to your calendar, read the common
// questions, get ready), then real client results. Copy: content/site.ts → callBooked.
export const metadata: Metadata = {
  title: "You're Almost There | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="funnel-step">
      <p className="step-pill">Step {n} of 4</p>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export default function CallBookedPage() {
  if (!videoFunnelOn) notFound(); // not published yet
  const c = site.callBooked;
  const { results } = site;
  const cut = c.sub.indexOf(":");
  const lead = cut > 0 ? c.sub.slice(0, cut) : "";
  const rest = cut > 0 ? c.sub.slice(cut + 1) : "";
  const clientResults = [
    { name: results.featured.name, headline: results.featured.headline, image: results.featured.image, quote: results.featured.quote },
    ...results.cards.map((r) => ({ name: "", ...r })),
  ];

  return (
    <main className="home funnel">
      <div className="funnel-inner">
        <h1 className="funnel-title"><span>{c.headline}</span></h1>
        <p className="funnel-lead">
          {lead ? <><b>{lead}</b>:{rest}</> : c.sub}
        </p>

        <Step n={1} title={c.video.title}>
          {c.video.src ? (
            <video className="funnel-video" src={c.video.src} poster={c.video.poster || undefined} controls playsInline preload="metadata" />
          ) : (
            <div className="funnel-video placeholder"><span>{c.video.placeholder}</span></div>
          )}
          <p className="funnel-confirm-line">{c.confirmText.line}</p>
          {/* "?&body=" is the form that opens the message ready to send on both iPhone and Android. */}
          <a className="funnel-confirm" href={`sms:${c.confirmText.phone}?&body=${encodeURIComponent(c.confirmText.message)}`}>{c.confirmText.button}</a>
        </Step>

        <Step n={2} title={c.calendar.title}>
          <p className="funnel-step-text"><Rich text={c.calendar.text} /></p>
          <figure className="funnel-shot">
            <img src={c.calendar.image} alt="The calendar invite with the Yes button" width={965} height={409} loading="lazy" />
            <figcaption>{c.calendar.caption}</figcaption>
          </figure>
        </Step>

        <Step n={3} title={c.faq.title}>
          <div className="funnel-faq">
            {c.faq.items.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<span aria-hidden>+</span></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </Step>

        <Step n={4} title={c.prepare.title}>
          <ul className="funnel-ticks">
            {c.prepare.list.map((t) => (
              <li key={t}><span aria-hidden>✓</span>{t}</li>
            ))}
          </ul>
        </Step>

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
