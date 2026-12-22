"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { firstName } from "@/lib/client-input";
import { legalRequestEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { deleteLegalRequest, getLegalRequest, updateLegalRequest, type LegalRequest } from "@/lib/legal";
import { appOrigin } from "@/lib/origin";
import { deleteFile } from "@/lib/storage";

export type Result = { ok: true; message: string } | { ok: false; error: string };

async function sendLink(r: LegalRequest): Promise<void> {
  const origin = await appOrigin();
  await sendEmail({ to: r.email, replyTo: env.coachEmails()[0], ...legalRequestEmail(firstName(r.full_name), `${origin}/sign/${r.token}`, r.program === "challenge") });
}

export async function resendLegalAction(id: string): Promise<Result> {
  await requireCoach("/coach/legal");
  const r = await getLegalRequest(id);
  if (!r) return { ok: false, error: "That agreement is gone." };
  if (r.status === "signed") return { ok: false, error: "They already signed." };
  try {
    await sendLink(r);
    await updateLegalRequest(r.id, { last_sent_at: new Date().toISOString() });
  } catch (err) {
    console.error("Legal resend failed", err);
    return { ok: false, error: "The email didn't send. Try again." };
  }
  revalidatePath("/coach/legal");
  revalidatePath("/coach/roster");
  revalidatePath("/coach/challenge");
  return { ok: true, message: `Sent again to ${r.email}` };
}

/** Cancels an unsigned request (the link stops working) or deletes a signed one with its PDF. */
export async function deleteLegalAction(id: string): Promise<Result> {
  await requireCoach("/coach/legal");
  const r = await getLegalRequest(id);
  if (!r) return { ok: true, message: "Removed" };
  if (r.pdf_path) await deleteFile("agreements", r.pdf_path).catch(() => undefined);
  await deleteLegalRequest(r.id);
  revalidatePath("/coach/legal");
  revalidatePath("/coach/roster");
  revalidatePath("/coach/challenge");
  return { ok: true, message: "Removed" };
}
