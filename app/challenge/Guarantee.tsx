import { challenge as C } from "@/content/challenge";
import Icon from "../components/Icon";
import Rich from "../components/Rich";

/** The money-back guarantee with its conditions in plain sight. Used on /challenge and /challenge/confirmed.
 *  The same conditions are in the Terms (content/legal.ts, section 7) and the challenge agreement (coaching-app/lib/agreement.ts). */
export default function Guarantee() {
  const g = C.guarantee;
  return (
    <section className="ch-sec" id="guarantee">
      <div className="ch-wrap ch-narrow">
        <div className="ch-guar">
          <p className="ch-guar-k">{g.kicker}</p>
          <h2 className="sec-title"><Rich text={g.title} /></h2>
          <p className="ch-guar-lead"><Rich text={g.lead} /></p>
          <h3>{g.termsTitle}</h3>
          <ul>{g.terms.map((t) => <li key={t}><Icon name="check" size={20} /><span>{t}</span></li>)}</ul>
          <p className="ch-guar-def"><Rich text={g.definition} /></p>
        </div>
      </div>
    </section>
  );
}
