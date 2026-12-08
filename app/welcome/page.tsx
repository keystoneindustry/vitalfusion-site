import type { Metadata } from "next";
import { site } from "@/content/site";

// Hidden page: where the checkout sends a new client right after they pay for coaching.
// Not in the menu, and search engines are told not to list it. Copy: content/site.ts → welcome.
export const metadata: Metadata = {
  title: "Welcome to the Team | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

/** "Some *word* here" → the starred word in the italic accent font. */
function starred(text: string) {
  return text.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part));
}

export default function WelcomePage() {
  const w = site.welcome;
  return (
    <main className="wrap welcome-page">
      <div className="welcome-top">
        <div className="check" aria-hidden="true">
          ✓
        </div>
        <p className="pill">{w.eyebrow}</p>
        <h1 className="display">{starred(w.headline)}</h1>
        <p className="body lead-body">{w.intro}</p>
      </div>

      <figure className="welcome-quote">
        <blockquote>“{w.quote}”</blockquote>
        <figcaption>{w.quoteBy}</figcaption>
      </figure>

      <h2 className="h2 steps-title">{w.stepsTitle}</h2>
      <ol className="vital">
        {w.steps.map((s, i) => (
          <li key={s.title}>
            <span className="vital-letter">{i + 1}</span>
            <div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mission-card">
        <p>{w.closing}</p>
      </div>

      <p className="sign">
        {w.signOff}
        <br />
        <strong>{site.coachName}</strong>
        <br />
        <span className="muted">{site.brand}</span>
      </p>
    </main>
  );
}
