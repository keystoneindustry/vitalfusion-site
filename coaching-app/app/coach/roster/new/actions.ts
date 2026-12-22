"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { firstName } from "@/lib/client-input";
import { addManualClient } from "@/lib/clients-roster";
import { dayNinety } from "@/lib/challenge";
import { loadPeople, saveLead } from "@/lib/crm";
import { isIsoDate, todayIn } from "@/lib/dates";
import { createClientFolder, driveConfigured, isOldScript } from "@/lib/drive";
import { legalRequestEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { insertLegalRequest, updateLegalRequest } from "@/lib/legal";
import { parseNewClient, type NewClientErrors, type NewClientInput } from "@/lib/new-client";
import { appOrigin } from "@/lib/origin";

export type AddResult = { ok: true; name: string; notes: string[]; /** Their signing link, to text them as well. */ link?: string } | { ok: false; error: string; errors?: NewClientErrors };

/**
 * "Add client and send agreement": saves the agreement request with its terms, emails the signing link (health
 * questions always included), and makes the client's Google Drive folder. With `send: false` it only adds them to the
 * Clients list (for someone who already signed elsewhere). The email and the folder never block each other.
 */
export async function addClientAction(input: NewClientInput, send: boolean, program: "challenge" | null = null): Promise<AddResult> {
  await requireCoach("/coach/roster/new");
  const challenge = program === "challenge";
  // The challenge is always 90 days and always has an agreement.
  const terms_ = challenge ? { ...input, kind: "package" as const, length: "13", unit: "weeks" as const, end: isIsoDate(input.start) ? dayNinety(input.start) : "" } : input;
  const { client, errors } = parseNewClient(terms_, todayIn());
  if (!client) return { ok: false, error: "A few things need fixing first.", errors };
  const notes: string[] = [];

  if (!send && !challenge) {
    const { pay_method: _m, price_total: _p, ...rest } = client;
    await addManualClient(rest);
    revalidatePath("/coach/roster");
    revalidatePath("/coach");
    return { ok: true, name: client.full_name, notes: ["Added without sending an agreement."] };
  }

  const { note: _note, ...terms } = client;
  const row = await insertLegalRequest({ ...terms, include_parq: true, program: challenge ? "challenge" : null });
  const link = `${await appOrigin()}/sign/${row.token}`;
  try {
    await sendEmail({ to: row.email, replyTo: env.coachEmails()[0], ...legalRequestEmail(firstName(row.full_name), link, challenge) });
    notes.push(`${challenge ? "Health questions and agreement" : "Agreement"} emailed to ${row.email}.`);
  } catch (err) {
    console.error("Agreement email failed", err);
    notes.push(`The email to ${row.email} didn't send. Use “Resend email” next to their name.`);
  }
  if (driveConfigured()) {
    try {
      const folder = await createClientFolder(row.full_name, row.program);
      if (folder) {
        await updateLegalRequest(row.id, { drive_folder_id: folder.id, drive_folder_url: folder.url });
        notes.push("Their Google Drive folder is ready.");
      }
    } catch (err) {
      console.error("Drive folder failed", err);
      notes.push(isOldScript(err) ? "No Drive folder yet: your Google Drive script needs the new version first. After that, tap “Make their Drive folder” on their row." : "Their Google Drive folder couldn't be made just now. It will be made when they sign.");
    }
  } else {
    notes.push("Google Drive isn't connected yet, so no folder was made.");
  }
  if (challenge) {
    // They said yes, so the CRM stops listing them as "not contacted yet".
    try {
      const lead = (await loadPeople()).people.find((p) => p.key === row.email);
      if (lead?.status === "new") await saveLead({ email: row.email }, { status: "talking", last_contacted_at: new Date().toISOString() });
    } catch (err) {
      console.error("CRM update after challenge forms failed", err);
    }
    revalidatePath("/coach/challenge");
  }
  revalidatePath("/coach/roster");
  revalidatePath("/coach");
  return { ok: true, name: row.full_name, notes, link };
}
