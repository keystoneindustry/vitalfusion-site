/** Loads what the Clients tab needs: signed agreements, Tyler's notes on them, and payments. Server only. */
import { cache } from "react";
import { todayIn } from "./dates";
import { listLegalRequests } from "./legal";
import { loadAllRevenue, type RevenueResult } from "./revenue";
import { buildRoster, type Roster, type RosterInput, type RosterNote } from "./roster";
import { db, q } from "./supabase";

export type TermPatch = { billing: "package" | "monthly"; coaching_weeks: number | null; start_date: string; end_date: string | null };
export type ManualClient = TermPatch & { full_name: string; email: string | null; phone: string | null; plan_total: number | null; plan_payments: number | null; plan_first_due: string | null; plan_down?: number | null; plan_down_due?: string | null; note: string | null };
type ManualRow = ManualClient & { id: string; created_at: string; drive_folder_id?: string | null; drive_folder_url?: string | null };

/** A hand-added client's Drive folder, if one has been linked. */
export async function getManualClient(id: string): Promise<ManualRow | null> {
  const rows = await db<ManualRow[]>(`roster_clients?select=*&id=eq.${q(id)}&limit=1`);
  return rows[0] ?? null;
}

export async function setManualFolder(id: string, folder: { id: string; url: string }): Promise<void> {
  await db(`roster_clients?id=eq.${q(id)}`, { method: "PATCH", prefer: "return=minimal", body: { drive_folder_id: folder.id, drive_folder_url: folder.url } });
}

export async function loadRosterNotes(): Promise<RosterNote[]> {
  return db<RosterNote[]>("client_roster?select=legal_id,ended_on,note,billing,coaching_weeks,start_date,end_date,hidden");
}

/** Clients Tyler added by hand, shaped like agreement clients so the roster treats both the same. */
export async function loadManualClients(): Promise<{ inputs: RosterInput[]; notes: RosterNote[] }> {
  const rows = await db<ManualRow[]>("roster_clients?select=*&order=created_at.desc&limit=500");
  return {
    inputs: rows.map((r) => ({ id: r.id, full_name: r.full_name, email: r.email ?? "", phone: r.phone, billing: r.billing, coaching_weeks: r.coaching_weeks, start_date: r.start_date, end_date: r.billing === "monthly" ? null : r.end_date, plan_total: r.plan_total, plan_payments: r.plan_payments, plan_first_due: r.plan_first_due, plan_down: r.plan_down ?? null, plan_down_due: r.plan_down_due ?? null, signed_at: null, manual: true })),
    // A monthly client's "last day" is kept in end_date for hand-added clients.
    notes: rows.map((r) => ({ legal_id: r.id, note: r.note, ended_on: r.billing === "monthly" ? r.end_date : null })),
  };
}

/** Agreement clients: the note, a monthly client's last day, and any change to the term (kept apart from the signed agreement). */
export async function saveRosterNote(legalId: string, patch: { ended_on: string | null; note: string | null } & Partial<TermPatch> & { hidden?: boolean }): Promise<void> {
  await db("client_roster?on_conflict=legal_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: { legal_id: legalId, ...patch, updated_at: new Date().toISOString() } });
}

export async function addManualClient(c: ManualClient): Promise<void> {
  await db("roster_clients", { method: "POST", prefer: "return=minimal", body: c });
}

export async function updateManualClient(id: string, c: Partial<ManualClient>): Promise<void> {
  await db(`roster_clients?id=eq.${q(id)}`, { method: "PATCH", prefer: "return=minimal", body: { ...c, updated_at: new Date().toISOString() } });
}

export async function deleteManualClient(id: string): Promise<void> {
  await db(`roster_clients?id=eq.${q(id)}`, { method: "DELETE", prefer: "return=minimal" });
}

/** Revenue is read once per page view even when Home needs it for both the numbers and the roster. */
export const loadRevenueOnce = cache((): Promise<RevenueResult> => loadAllRevenue());

export async function loadRoster(): Promise<{ roster: Roster; money: RevenueResult }> {
  const [legal, notes, manual, money] = await Promise.all([listLegalRequests(), loadRosterNotes().catch(() => []), loadManualClients().catch(() => ({ inputs: [], notes: [] })), loadRevenueOnce()]);
  return { roster: buildRoster([...legal.filter((l) => l.status === "signed"), ...manual.inputs], [...notes, ...manual.notes], money.pays, todayIn()), money };
}
