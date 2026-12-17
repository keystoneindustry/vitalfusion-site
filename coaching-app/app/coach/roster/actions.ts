"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { addManualClient, deleteManualClient, saveRosterNote, updateManualClient, type TermPatch } from "@/lib/clients-roster";
import { endDateFromWeeks, isIsoDate } from "@/lib/dates";
import { listLegalRequests } from "@/lib/legal";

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

/** Adds a client by hand (someone who didn't sign through the Legal tab). */
export async function addClientAction(_prev: { error?: string; added?: string }, form: FormData): Promise<{ error?: string; added?: string }> {
  await requireCoach("/coach/roster");
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const name = get("name").replace(/\s+/g, " ").slice(0, 120);
  const email = get("email").toLowerCase();
  if (name.length < 2) return { error: "Add their name." };
  if (email && !EMAIL.test(email)) return { error: "That email doesn't look right." };
  const term = parseTerm({ billing: get("billing"), start: get("start"), weeks: get("weeks"), end: "" });
  if (typeof term === "string") return { error: term };
  // Optional payment plan: all three or none.
  const total = Number(get("plan_total").replace(/[$,\s]/g, ""));
  const payments = Number(get("plan_payments"));
  const firstDue = get("plan_first_due");
  const anyPlan = get("plan_total") || get("plan_payments") || firstDue;
  let plan = { plan_total: null as number | null, plan_payments: null as number | null, plan_first_due: null as string | null };
  if (anyPlan && term.billing === "package") {
    if (!(total > 0) || !Number.isInteger(payments) || payments < 2 || payments > 36 || !isIsoDate(firstDue)) return { error: "For a payment plan, fill in the total, the number of payments (2 to 36) and the first due date. Or leave all three empty." };
    plan = { plan_total: Math.round(total * 100) / 100, plan_payments: payments, plan_first_due: firstDue };
  }
  try {
    await addManualClient({ ...term, ...plan, full_name: name, email: email || null, phone: get("phone").slice(0, 40) || null, note: get("note").slice(0, 2000) || null });
  } catch (err) {
    console.error("Add client failed", err);
    return { error: "Couldn't add them. Try again." };
  }
  fresh();
  return { added: name };
}
