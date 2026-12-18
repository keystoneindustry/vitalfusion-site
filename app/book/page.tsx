import type { Metadata } from "next";
import { site } from "@/content/site";
import Rich from "../components/Rich";
import BookCall from "./BookCall";

// Hidden page (not in the menu, not listed in search engines): where someone lands right after sending
// the application (unless they answered "No" to the invest question). They book their strategy call here.
// Copy: content/site.ts → bookCall.
export const metadata: Metadata = {
  title: "Book Your Strategy Session | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

export default function BookPage() {
  const b = site.bookCall;
  return (
    <main className="home funnel">
      <div className="funnel-inner">
        <p className="hero-eyebrow"><span aria-hidden />{b.eyebrow}</p>
        <h1 className="funnel-title"><Rich text={b.headline} /></h1>
        <p className="funnel-sub">{b.sub}</p>

        <div className="funnel-card">
          <h2>{b.coversTitle}</h2>
          <ul>
            {b.covers.map((c) => (
              <li key={c}><span aria-hidden>→</span>{c}</li>
            ))}
          </ul>
          <p className="funnel-note">{b.note}</p>
          <a href="#calendar" className="btn-cta">{b.button} <span aria-hidden>↓</span></a>
        </div>

        <h2 className="funnel-h2" id="calendar">{b.calendarTitle}</h2>
      </div>
      <div className="book-wide">
        <BookCall />
      </div>
    </main>
  );
}
