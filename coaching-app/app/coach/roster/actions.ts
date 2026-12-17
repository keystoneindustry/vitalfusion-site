"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { saveRosterNote } from "@/lib/clients-roster";
import { isIsoDate } from "@/lib/dates";

/** Saves Tyler's note on a client and, for monthly clients, the day coaching ended (empty = still going). */
export async function saveClientNoteAction(input: { id: string; endedOn: string; note: string }): Promise<{ ok: boolean; error?: string }> {
  await requireCoach("/coach/roster");
  if (!/^[0-9a-f-]{36}$/i.test(input.id)) return { ok: false, error: "Couldn't find that client." };
  const ended = input.endedOn.trim();
  if (ended && !isIsoDate(ended)) return { ok: false, error: "That date doesn't look right." };
  try {
    await saveRosterNote(input.id, { ended_on: ended || null, note: input.note.trim().slice(0, 2000) || null });
  } catch (err) {
    console.error("Client note save failed", err);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  revalidatePath("/coach/roster");
  revalidatePath("/coach");
  return { ok: true };
}
