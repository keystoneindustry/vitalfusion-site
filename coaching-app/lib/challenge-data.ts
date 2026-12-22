/** Database side of the 90 Day Challenge tab. Server only; the logic lives in lib/challenge.ts. */
import { buildChallenge, type ChallengeClient, type ChallengeSettings, type ProgressRow, type Tick } from "./challenge";
import { loadRevenueOnce, loadRosterNotes } from "./clients-roster";
import { todayIn } from "./dates";
import { listLegalRequests, type LegalRequest } from "./legal";
import type { RevenueResult } from "./revenue";
import { getSettings } from "./settings";
import { db, q } from "./supabase";

export async function loadChallenge(): Promise<{ clients: ChallengeClient[]; requests: LegalRequest[]; money: RevenueResult }> {
  const [requests, notes, progress, money] = await Promise.all([listLegalRequests(), loadRosterNotes(), db<ProgressRow[]>("challenge_progress?select=*"), loadRevenueOnce()]);
  return { clients: buildChallenge(requests, notes, progress, money.pays, todayIn()), requests, money };
}

export async function saveProgress(legalId: string, patch: Partial<Record<Tick, boolean>> & Partial<Pick<ProgressRow, "checkin_group" | "checkins">>): Promise<void> {
  await db("challenge_progress?on_conflict=legal_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: { legal_id: legalId, ...patch, updated_at: new Date().toISOString() } });
}

export async function getProgress(legalId: string): Promise<ProgressRow | null> {
  const rows = await db<ProgressRow[]>(`challenge_progress?select=*&legal_id=eq.${q(legalId)}&limit=1`);
  return rows[0] ?? null;
}

export async function loadChallengeSettings(): Promise<ChallengeSettings> {
  const s = await getSettings();
  return { price: s.challenge_price, planTotal: s.challenge_plan_total, planPayments: s.challenge_plan_payments, payUrl: s.challenge_pay_url, planUrl: s.challenge_plan_url };
}

/** Where a challenge person pays after signing: the plan's checkout or the pay-in-full one. Null when no link is saved. */
export async function payLinkFor(r: Pick<LegalRequest, "program" | "plan_total">): Promise<string | null> {
  if (r.program !== "challenge") return null;
  const s = await loadChallengeSettings().catch(() => null);
  return (r.plan_total ? s?.planUrl : s?.payUrl) || null;
}
