"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { dayNinety, parseChallengeSettings, TICKS, type ChallengeSettings, type Tick } from "@/lib/challenge";
import { getProgress, saveProgress } from "@/lib/challenge-data";
import { saveRosterNote } from "@/lib/clients-roster";
import { isIsoDate } from "@/lib/dates";
import { getLegalRequest, updateLegalRequest, type LegalRequest } from "@/lib/legal";
import { setSetting } from "@/lib/settings";

export type Result = { ok: true } | { ok: false; error: string };
const FAILED: Result = { ok: false, error: "Couldn't save. Try again." };

function fresh() {
  revalidatePath("/coach/challenge");
  revalidatePath("/coach");
}

async function find(id: string): Promise<LegalRequest | null> {
  const r = await getLegalRequest(String(id));
  return r?.program === "challenge" ? r : null;
}

/** A setup tick: added to Trainerize, form in, plan live, paid another way, health answers read. */
export async function tickAction(id: string, key: Tick, on: boolean): Promise<Result> {
  await requireCoach("/coach/challenge");
  if (!TICKS.includes(key) || !(await find(id))) return { ok: false, error: "Couldn't find that client." };
  try {
    await saveProgress(id, { [key]: Boolean(on) });
  } catch (err) {
    console.error("Challenge tick failed", err);
    return FAILED;
  }
  fresh();
  return { ok: true };
}

/** Marks one weekly check-in done or missed (or clears it). */
export async function checkinAction(id: string, week: number, value: "done" | "missed" | null): Promise<Result> {
  await requireCoach("/coach/challenge");
  if (!Number.isInteger(week) || week < 1 || week > 13 || (value !== null && value !== "done" && value !== "missed")) return FAILED;
  if (!(await find(id))) return { ok: false, error: "Couldn't find that client." };
  try {
    const checkins = { ...((await getProgress(id))?.checkins ?? {}) };
    if (value) checkins[week] = value;
    else delete checkins[week];
    await saveProgress(id, { checkins });
  } catch (err) {
    console.error("Challenge check-in failed", err);
    return FAILED;
  }
  fresh();
  return { ok: true };
}

/**
 * Day 1, check-in group and notes. Before they sign, a new day 1 goes on the agreement they're about to sign. After they
 * sign, it only changes this list: the signed agreement is never touched.
 */
export async function saveChallengeAction(input: { id: string; start: string; group: string; note: string }): Promise<Result> {
  await requireCoach("/coach/challenge");
  const r = await find(input.id);
  if (!r) return { ok: false, error: "Couldn't find that client." };
  if (!isIsoDate(input.start)) return { ok: false, error: "Pick their day 1." };
  const end = dayNinety(input.start);
  const note = input.note.trim().slice(0, 2000) || null;
  try {
    const clear = { billing: null, start_date: null, end_date: null, coaching_weeks: null } as unknown as Parameters<typeof saveRosterNote>[1];
    if (r.status === "sent") {
      if (input.start !== r.start_date) await updateLegalRequest(r.id, { start_date: input.start, end_date: end });
      await saveRosterNote(r.id, { ...clear, ended_on: null, note });
    } else {
      const moved = input.start !== r.start_date;
      await saveRosterNote(r.id, { ...(moved ? { billing: "package" as const, start_date: input.start, end_date: end, coaching_weeks: 13 } : clear), ended_on: null, note });
    }
    await saveProgress(r.id, { checkin_group: input.group === "A" || input.group === "B" ? input.group : null });
  } catch (err) {
    console.error("Challenge save failed", err);
    return FAILED;
  }
  fresh();
  return { ok: true };
}

/** Takes a signed client off this tab. Their signed agreement and PDF are kept. */
export async function removeChallengeAction(id: string): Promise<Result> {
  await requireCoach("/coach/challenge");
  if (!(await find(id))) return { ok: false, error: "Couldn't find that client." };
  try {
    await saveRosterNote(id, { ended_on: null, note: null, hidden: true });
  } catch (err) {
    console.error("Challenge remove failed", err);
    return FAILED;
  }
  fresh();
  return { ok: true };
}

export async function saveChallengeSettingsAction(input: ChallengeSettings): Promise<Result> {
  await requireCoach("/coach/challenge");
  const p = parseChallengeSettings(input);
  if ("error" in p) return { ok: false, error: p.error };
  try {
    await Promise.all([
      setSetting("challenge_price", p.ok.price),
      setSetting("challenge_plan_total", p.ok.planTotal),
      setSetting("challenge_plan_payments", p.ok.planPayments),
      setSetting("challenge_pay_url", p.ok.payUrl),
      setSetting("challenge_plan_url", p.ok.planUrl),
    ]);
  } catch (err) {
    console.error("Challenge settings failed", err);
    return FAILED;
  }
  fresh();
  return { ok: true };
}
