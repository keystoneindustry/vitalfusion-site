/** How each strategy session went (table call_outcomes), marked by Tyler on the Business tab. */
import type { Call } from "./cal";
import { db } from "./supabase";

export type Outcome = { booking_uid: string; email: string | null; name: string | null; start_at: string | null; showed: boolean | null; closed: boolean | null };
export type CallStats = { held: number; marked: number; showed: number; noShow: number; closed: number; unmarked: number; showRate: number | null; closeRate: number | null };

export async function loadOutcomes(): Promise<Outcome[]> {
  return db<Outcome[]>("call_outcomes?select=booking_uid,email,name,start_at,showed,closed&order=start_at.desc&limit=500");
}

export async function saveOutcome(o: Outcome): Promise<void> {
  await db("call_outcomes?on_conflict=booking_uid", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: { ...o, updated_at: new Date().toISOString() } });
}

/** Pure: show rate (of calls marked) and close rate (of calls that showed). A "closed" call counts as showed. */
export function callStats(calls: Pick<Call, "uid">[], outcomes: Outcome[]): CallStats {
  const by = new Map(outcomes.map((o) => [o.booking_uid, o]));
  let showed = 0;
  let noShow = 0;
  let closed = 0;
  for (const c of calls) {
    const o = by.get(c.uid);
    if (!o) continue;
    const came = o.showed === true || o.closed === true;
    if (came) showed++;
    else if (o.showed === false) noShow++;
    if (o.closed === true) closed++;
  }
  const marked = showed + noShow;
  return { held: calls.length, marked, showed, noShow, closed, unmarked: calls.length - marked, showRate: marked ? Math.round((showed / marked) * 100) : null, closeRate: showed ? Math.round((closed / showed) * 100) : null };
}
