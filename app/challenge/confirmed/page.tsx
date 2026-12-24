import type { Metadata } from "next";
import { challenge as C } from "@/content/challenge";
import { site } from "@/content/site";
import { hasStarted } from "@/lib/challenge";
import Rich from "../../components/Rich";
import Faq from "../Faq";
import Guarantee from "../Guarantee";
import Confirmed from "./Confirmed";

// Where the challenge form sends people after they sign up: video, "Text Tyler", the guarantee, then the questions.
// Hidden: not in the menu, not listed by search engines. No Meta Pixel here (the form reports the sign-up before they leave it).
export const metadata: Metadata = { title: "You're on the list | The 90-Day Challenge", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function ChallengeConfirmed() {
  const started = hasStarted();
  return (
    <main className="home lp ch">
      <Confirmed smsTo={site.callBooked.confirmText.phone} />
      <Guarantee />
      <section className="ch-sec ch-conf-end">
        <div className="ch-wrap ch-narrow">
          <h2 className="sec-title"><Rich text={C.faq.title} /></h2>
          <Faq items={C.faq.items.filter((f) => !started || !f.q.includes("January 4")).map((f) => ({ q: f.q, a: ("after" in f && f.after) || f.a }))} />
        </div>
      </section>
    </main>
  );
}
