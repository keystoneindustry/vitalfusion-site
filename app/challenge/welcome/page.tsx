import type { Metadata } from "next";
import { challenge as C } from "@/content/challenge";
import { site } from "@/content/site";
import Rich from "../../components/Rich";

// Hidden page: where Commas sends someone right after they pay for the 90-Day Challenge.
// Not in the menu, and search engines are told not to list it. Copy: content/challenge.ts → welcome.
export const metadata: Metadata = {
  title: "You're In | The 90-Day Challenge",
  robots: { index: false, follow: false },
};

export default function ChallengeWelcomePage() {
  const w = C.welcome;
  return (
    <main className="home lp ch ch-welcome">
      <div className="ch-wrap ch-narrow">
        <div className="ch-tick" aria-hidden="true">✓</div>
        <p className="ch-kicker"><b>{C.name}</b><span>{w.kicker}</span></p>
        <h1><Rich text={w.headline} /></h1>
        <p className="ch-w-lead">{w.lead}</p>
        <p className="ch-w-text">{w.text}</p>
        <div className="ch-days" aria-hidden="true">
          {Array.from({ length: 90 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 9}ms` }} />)}
        </div>
        <p className="ch-w-grid">{w.grid}</p>
        <div className="ch-w-next"><h2>{w.next.title}</h2><p>{w.next.text}</p></div>
        <p className="ch-by"><b>{w.signoff}</b>{site.coachName}</p>
      </div>
    </main>
  );
}
