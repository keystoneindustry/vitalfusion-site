import { challenge as C } from "@/content/challenge";
import Rich from "../components/Rich";

/** The money-back guarantee, short version (Tyler, Dec 24: just the headline and one line). Used on /challenge and /challenge/confirmed.
 *  The full conditions are in the Terms (content/legal.ts, section 7) and the challenge agreement (coaching-app/lib/agreement.ts). */
export default function Guarantee() {
  const g = C.guarantee;
  return (
    <section className="ch-sec" id="guarantee">
      <div className="ch-wrap ch-narrow">
        <div className="ch-guar">
          <p className="ch-guar-k">{g.kicker}</p>
          <h2 className="sec-title"><Rich text={g.title} /></h2>
          <p className="ch-guar-lead"><Rich text={g.lead} /></p>
        </div>
      </div>
    </section>
  );
}
