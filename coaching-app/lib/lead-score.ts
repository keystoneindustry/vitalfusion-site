/**
 * Lead scoring (pure): a 0 to 100 guess at how likely an open lead is to become a client, from what they've done.
 * It only orders the list; it never hides anyone. The reasons are shown so Tyler can see why.
 */
import type { Person } from "./crm-logic";
import { daysBetween } from "./dates";

export type LeadScore = { score: number; level: "hot" | "warm" | "cool"; reasons: string[] };

export function scoreLead(p: Person, today: string): LeadScore | null {
  if (p.status === "client" || p.status === "not_fit") return null;
  const ago = (iso: string) => Math.max(0, daysBetween(iso.slice(0, 10), today));
  let score = 0;
  const reasons: string[] = [];
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };

  const kinds = new Set(p.activities.map((a) => a.kind));
  if (p.applied) add(40, kinds.has("application") ? "Applied for coaching" : "Signed up for the challenge");
  else if (kinds.has("application_partial")) add(20, "Started the application");

  if (p.rating === "Hot") add(20, "Hot on the calculator");
  else if (p.rating === "Warm") add(8, "Warm on the calculator");

  const freebies = [...kinds].filter((k) => k !== "application" && k !== "application_partial" && k !== "challenge").length;
  if (freebies >= 2) add(10, `Grabbed ${freebies} different freebies`);

  if (p.status === "call_booked") add(25, "Call booked");
  else if (p.status === "talking") add(15, "In conversation");

  const last = ago(p.lastSeen);
  if (last <= 2) add(15, "Active in the last 2 days");
  else if (last <= 7) add(10, "Active this week");
  else if (last <= 14) add(4, "Active in the last 2 weeks");
  else if (last > 45) add(-10, "Quiet for 45+ days");

  if (p.ad?.ad || p.ad?.campaign) add(4, "Came from an ad");
  if (p.phone || p.instagram) add(4, "Left a phone or Instagram");

  // Reached out, heard nothing for a while: cooling off.
  if (p.status === "contacted" && p.lastContactedAt && ago(p.lastContactedAt) >= 10) add(-12, "No reply for 10+ days");

  score = Math.max(0, Math.min(100, score));
  return { score, level: score >= 55 ? "hot" : score >= 28 ? "warm" : "cool", reasons };
}

/** Open leads, best first. */
export function rankLeads(people: Person[], today: string): { person: Person; score: LeadScore }[] {
  return people
    .flatMap((person) => {
      const score = scoreLead(person, today);
      return score ? [{ person, score }] : [];
    })
    .sort((a, b) => b.score.score - a.score.score || (a.person.lastSeen < b.person.lastSeen ? 1 : -1));
}
