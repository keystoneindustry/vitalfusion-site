"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { deleteManualClient, getManualClient, setManualFolder, saveRosterNote, updateManualClient, type TermPatch } from "@/lib/clients-roster";
import { endDateFromWeeks, isIsoDate } from "@/lib/dates";
import { getLegalRequest, listLegalRequests, updateLegalRequest } from "@/lib/legal";
import { createClientFolder, driveConfigured, listFolder, type DriveFile } from "@/lib/drive";

type Result = { ok: true } | { ok: false; error: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fresh() {
  revalidatePath("/coach/roster");
  revalidatePath("/coach");
}

/** Checks a term: package needs a start and a length (the end date is worked out unless one is given); monthly needs a start. */
function parseTerm(i: { billing: string; start: string; weeks: string; end: string }): TermPatch | string {
  const billing = i.billing === "monthly" ? "monthly" : "package";
  if (!isIsoDate(i.start)) return "Pick a start date.";
  if (billing === "monthly") return { billing, start_date: i.start, coaching_weeks: null, end_date: null };
  const weeks = Number(i.weeks);
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 260) return "Length needs to be a number of weeks, like 12.";
  const end = i.end.trim() ? i.end.trim() : endDateFromWeeks(i.start, weeks);
  if (!isIsoDate(end) || end < i.start) return "The end date needs to be after the start date.";
  return { billing, start_date: i.start, coaching_weeks: weeks, end_date: end };
}

export type ClientEdit = { id: string; manual: boolean; name: string; email: string; phone: string; billing: string; start: string; weeks: string; end: string; endedOn: string; note: string };

/**
 * Saves a client's details. For a client from a signed agreement, the term change is stored next to it and the signed
 * agreement itself is never changed. For a client added by hand, the record itself is updated.
 */
export async function saveClientAction(input: ClientEdit): Promise<Result> {
  await requireCoach("/coach/roster");
  if (!UUID.test(input.id)) return { ok: false, error: "Couldn't find that client." };
  const term = parseTerm(input);
  if (typeof term === "string") return { ok: false, error: term };
  const ended = input.endedOn.trim();
  if (ended && (!isIsoDate(ended) || ended < term.start_date)) return { ok: false, error: "Their last day needs to be a date after they started." };
  const note = input.note.trim().slice(0, 2000) || null;
  try {
    if (input.manual) {
      const name = input.name.trim().replace(/\s+/g, " ").slice(0, 120);
      const email = input.email.trim().toLowerCase();
      if (name.length < 2) return { ok: false, error: "Add their name." };
      if (email && !EMAIL.test(email)) return { ok: false, error: "That email doesn't look right." };
      await updateManualClient(input.id, { ...term, end_date: term.billing === "monthly" ? ended || null : term.end_date, full_name: name, email: email || null, phone: input.phone.trim().slice(0, 40) || null, note });
    } else {
      // Only keep a term change when it differs from what they signed, so untouched clients keep following their agreement.
      const signed = (await listLegalRequests()).find((l) => l.id === input.id);
      if (!signed) return { ok: false, error: "Couldn't find that client." };
      const same = signed.billing === term.billing && signed.start_date === term.start_date && (term.billing === "monthly" || (signed.coaching_weeks === term.coaching_weeks && signed.end_date === term.end_date));
      const change = same ? { billing: null, start_date: null, coaching_weeks: null, end_date: null } : term;
      await saveRosterNote(input.id, { ...(change as Partial<TermPatch>), ended_on: term.billing === "monthly" ? ended || null : null, note });
    }
  } catch (err) {
    console.error("Client save failed", err);
    return { ok: false, error: "Couldn't save. Try again." };
  }
  fresh();
  return { ok: true };
}

/** Takes a client off the list. A hand-added client is deleted; an agreement client is only hidden (the signed agreement stays in Legal). */
export async function removeClientAction(id: string, manual: boolean): Promise<Result> {
  await requireCoach("/coach/roster");
  if (!UUID.test(id)) return { ok: false, error: "Couldn't find that client." };
  try {
    if (manual) await deleteManualClient(id);
    else await saveRosterNote(id, { ended_on: null, note: null, hidden: true });
  } catch (err) {
    console.error("Client remove failed", err);
    return { ok: false, error: "Couldn't remove them. Try again." };
  }
  fresh();
  return { ok: true };
}

export type DocsResult = { ok: true; folderUrl: string | null; files: DriveFile[] } | { ok: false; error: string; noFolder?: boolean };

/**
 * What's in this client's Google Drive folder. With `create`, a client who has no folder linked yet gets one
 * (or is linked to the folder that already carries their exact name).
 */
export async function clientDocsAction(id: string, manual: boolean, create = false): Promise<DocsResult> {
  await requireCoach("/coach/roster");
  if (!UUID.test(id)) return { ok: false, error: "Couldn't find that client." };
  if (!driveConfigured()) return { ok: false, error: "Google Drive isn't connected." };
  try {
    const row = manual ? await getManualClient(id) : await getLegalRequest(id);
    if (!row) return { ok: false, error: "Couldn't find that client." };
    let folderId = row.drive_folder_id ?? null;
    let folderUrl = row.drive_folder_url ?? null;
    if (!folderId) {
      if (!create) return { ok: false, noFolder: true, error: "No Drive folder linked yet." };
      const folder = await createClientFolder(row.full_name, "program" in row ? row.program : null);
      if (!folder) return { ok: false, error: "Couldn't make the folder." };
      if (manual) await setManualFolder(id, folder);
      else await updateLegalRequest(id, { drive_folder_id: folder.id, drive_folder_url: folder.url });
      folderId = folder.id;
      folderUrl = folder.url;
    }
    return { ok: true, folderUrl, files: (await listFolder(folderId)) ?? [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    console.error("Client docs failed", err);
    if (/Unknown action/i.test(message)) return { ok: false, error: "Your Drive script is the older version, which can't list files yet. Update it with the new script and the documents will show here." };
    return { ok: false, error: "Couldn't read their Drive folder just now." };
  }
}
