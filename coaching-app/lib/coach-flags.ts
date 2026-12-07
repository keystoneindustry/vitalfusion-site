/** Things in the coaching app that need Tyler's attention: getting each new client through setup and into Trainerize. Pure. */

import { daysBetween, formatDate, renewalDue, timeAgo } from "./dates";
import type { ClientRow } from "./clients";
import { ONBOARDING_STEPS, stepIndex } from "./onboarding";
import { formatCallTime } from "./booking";

export type Flag = { id: string; text: string; href?: string };

export function coachFlags(current: ClientRow[], today: string, now: Date = new Date()): Flag[] {
  const flags: Flag[] = [];
  for (const c of current) {
    const open = c.stage !== "paused" && c.stage !== "finished";
    if (open && !c.in_trainerize) {
      flags.push({ id: c.id, text: `📲 Add ${c.full_name} to Trainerize, so their download email is waiting for them. Then tick “In Trainerize”.` });
    }
    if (c.health_flag) {
      flags.push({ id: c.id, text: `⚠️ ${c.full_name} answered YES on the health questions: review before you build their plan` });
    }
    if (c.stage === "invited" && !c.invited_at) {
      flags.push({ id: c.id, text: `${c.full_name} hasn't been sent an invite yet`, href: `/coach/clients/${c.id}/details` });
    }
    if (c.stage === "invited" && c.invited_at && !c.first_signed_in_at && daysBetween(c.invited_at.slice(0, 10), today) >= 3) {
      flags.push({ id: c.id, text: `${c.full_name} hasn't opened their invite (sent ${timeAgo(c.invited_at, now)}): text them, or resend it`, href: `/coach/clients/${c.id}/details` });
    }
    const stuckOn = c.onboarding_step === "done" ? undefined : ONBOARDING_STEPS[stepIndex(c.onboarding_step)];
    if (stuckOn && c.first_signed_in_at && open) {
      const last = (c.last_seen_at ?? c.first_signed_in_at).slice(0, 10);
      if (daysBetween(last, today) >= 2) {
        flags.push({
          id: c.id,
          text: `⏸️ ${c.full_name} stopped at “${stuckOn.label}” (last opened ${timeAgo(c.last_seen_at ?? c.first_signed_in_at, now)})`,
        });
      }
    }
    if (c.onboarding_step === "done" && !c.kickoff_at && c.stage === "onboarding") {
      flags.push({
        id: c.id,
        text: `📞 ${c.full_name} finished setup but no kickoff call time came through from Cal.com: check your bookings, then set it in Details`,
        href: `/coach/clients/${c.id}/details`,
      });
    }
    if (c.onboarding_step === "done" && c.kickoff_at && Date.parse(c.kickoff_at) > now.getTime() && open) {
      flags.push({ id: c.id, text: `🧠 Build ${c.full_name}'s plan in Trainerize before their kickoff call (${formatCallTime(c.kickoff_at)})` });
    }
    if (renewalDue(c.end_date, today) && c.stage !== "paused") {
      flags.push({
        id: c.id,
        text:
          c.billing === "monthly"
            ? `${c.full_name} cancelled monthly coaching: last day ${formatDate(c.end_date, false)}`
            : `${c.full_name}'s package ends ${formatDate(c.end_date, false)}: renewal coming up`,
      });
    }
  }
  return flags;
}
