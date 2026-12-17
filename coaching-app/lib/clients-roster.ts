/** Loads what the Clients tab needs: signed agreements, Tyler's notes on them, and payments. Server only. */
import { cache } from "react";
import { todayIn } from "./dates";
import { listLegalRequests } from "./legal";
import { loadAllRevenue, type RevenueResult } from "./revenue";
import { buildRoster, type Roster, type RosterNote } from "./roster";
import { db } from "./supabase";

export async function loadRosterNotes(): Promise<RosterNote[]> {
  return db<RosterNote[]>("client_roster?select=legal_id,ended_on,note");
}

export async function saveRosterNote(legalId: string, patch: { ended_on: string | null; note: string | null }): Promise<void> {
  await db("client_roster?on_conflict=legal_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: { legal_id: legalId, ...patch, updated_at: new Date().toISOString() } });
}

/** Revenue is read once per page view even when Home needs it for both the numbers and the roster. */
export const loadRevenueOnce = cache((): Promise<RevenueResult> => loadAllRevenue());

export async function loadRoster(): Promise<{ roster: Roster; money: RevenueResult }> {
  const [legal, notes, money] = await Promise.all([listLegalRequests(), loadRosterNotes().catch(() => []), loadRevenueOnce()]);
  return { roster: buildRoster(legal.filter((l) => l.status === "signed"), notes, money.pays, todayIn()), money };
}
