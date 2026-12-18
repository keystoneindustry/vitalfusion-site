import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { videoFunnelOn } from "@/lib/video-funnel";
import { site } from "@/content/site";
import BookCall from "./BookCall";

// Hidden page (not in the menu, not listed in search engines): where someone lands right after sending
// the application (unless they answered "No" to the invest question). They book their strategy call here.
// Copy: content/site.ts → bookCall.
export const metadata: Metadata = {
  title: "Book Your Strategy Session | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

export default function BookPage() {
  if (!videoFunnelOn) notFound(); // not published yet
  const b = site.bookCall;
  return (
    <main className="home funnel">
      <div className="funnel-inner">
        <h1 className="funnel-title two-line">
          <span className="accent">{b.headline}</span>
          <span>{b.sub}</span>
        </h1>

        <div className="funnel-card">
          <h2>{b.cardTitle}</h2>
          <p className="funnel-card-sub">{b.coversTitle}</p>
          <ul>
            {b.covers.map((c) => (
              <li key={c}><span aria-hidden>→</span>{c}</li>
            ))}
          </ul>
          <p className="funnel-note">{b.note}</p>
          <a href="#calendar" className="funnel-btn">{b.button} <span aria-hidden>↓</span></a>
        </div>
        <div id="calendar" className="funnel-anchor" />
      </div>
      <div className="book-wide">
        <BookCall />
      </div>
    </main>
  );
}
