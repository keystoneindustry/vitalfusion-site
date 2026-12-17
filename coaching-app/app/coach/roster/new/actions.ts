"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { firstName } from "@/lib/client-input";
import { addManualClient } from "@/lib/clients-roster";
import { todayIn } from "@/lib/dates";
import { createClientFolder, driveConfigured } from "@/lib/drive";
import { legalRequestEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { insertLegalRequest, updateLegalRequest } from "@/lib/legal";
import { parseNewClient, type NewClientErrors, type NewClientInput } from "@/lib/new-client";
import { appOrigin } from "@/lib/origin";

export type AddResult = { ok: true; name: string; notes: string[] } | { ok: false; error: string; errors?: NewClientErrors };

/**
 * "Add client and send agreement": saves the agreement request with its terms, emails the signing link (health
 * questions always included), and makes the client's Google Drive folder. With `send: false` it only adds them to the
 * Clients list (for someone who already signed elsewhere). The email and the folder never block each other.
 */
export async function addClientAction(input: NewClientInput, send: boolean): Promise<AddResult> {
  await requireCoach("/coach/roster/new");
  const { client, errors } = parseNewClient(input, todayIn());
  if (!client) return { ok: false, error: "A few things need fixing first.", errors };
  const notes: string[] = [];

  if (!send) {
    const { pay_method: _m, price_total: _p, ...rest } = client;
    await addManualClient(rest);
    revalidatePath("/coach/roster");
    revalidatePath("/coach");
    return { ok: true, name: client.full_name, notes: ["Added without sending an agreement."] };
  }

  const { note: _note, ...terms } = client;
  const row = await insertLegalRequest({ ...terms, include_parq: true });
  try {
    const origin = await appOrigin();
    await sendEmail({ to: row.email, replyTo: env.coachEmails()[0], ...legalRequestEmail(firstName(row.full_name), `${origin}/sign/${row.token}`) });
    notes.push(`Agreement emailed to ${row.email}.`);
  } catch (err) {
    console.error("Agreement email failed", err);
    notes.push(`The email to ${row.email} didn't send. Use “Resend email” next to their name.`);
  }
  if (driveConfigured()) {
    try {
      const folder = await createClientFolder(row.full_name);
      if (folder) {
        await updateLegalRequest(row.id, { drive_folder_id: folder.id, drive_folder_url: folder.url });
        notes.push("Their Google Drive folder is ready.");
      }
    } catch (err) {
      console.error("Drive folder failed", err);
      notes.push("Their Google Drive folder couldn't be made just now. It will be made when they sign.");
    }
  } else {
    notes.push("Google Drive isn't connected yet, so no folder was made.");
  }
  revalidatePath("/coach/roster");
  revalidatePath("/coach");
  return { ok: true, name: row.full_name, notes };
}
