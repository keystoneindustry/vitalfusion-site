"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireCoach } from "@/lib/auth";
import { saveOutcome } from "@/lib/call-outcomes";
import { env } from "@/lib/env";
import { setSetting } from "@/lib/settings";
import { sendWeeklyEmail } from "@/lib/weekly";

export type GoalsState = { saved?: boolean; error?: string };

/** Monthly goals (empty = no goal) and whether the Monday summary email goes out. */
export async function saveGoalsAction(_prev: GoalsState, form: FormData): Promise<GoalsState> {
  await requireCoach("/coach/business");
  const num = (key: string, max: number): string | null => {
    const raw = String(form.get(key) ?? "").replace(/[$,\s]/g, "");
    if (!raw) return "";
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 && n <= max ? String(Math.round(n)) : null;
  };
  const revenue = num("goal_revenue", 10_000_000);
  const clients = num("goal_clients", 1000);
  const leads = num("goal_leads", 100_000);
  if (revenue === null || clients === null || leads === null) return { error: "Goals need to be plain numbers, like 10000." };
  await Promise.all([setSetting("goal_revenue", revenue), setSetting("goal_clients", clients), setSetting("goal_leads", leads), setSetting("weekly_email", form.get("weekly_email") ? "on" : "off")]);
  revalidatePath("/coach/business");
  revalidatePath("/coach");
  return { saved: true };
}

export async function sendWeeklyTestAction(): Promise<{ ok: boolean; message: string }> {
  await requireCoach("/coach/business");
  const h = await headers();
  const origin = env.appUrl() || `https://${h.get("host") ?? "app.vitalfusioncoaching.com"}`;
  try {
    const r = await sendWeeklyEmail(origin, { force: true });
    return r.sent ? { ok: true, message: "Sent. Check your inbox." } : { ok: false, message: "Couldn't send it." };
  } catch (err) {
    console.error("Weekly test failed", err);
    return { ok: false, message: "The test email didn't send. Try again." };
  }
}

/** Marks how a strategy session went. */
export async function saveOutcomeAction(input: { uid: string; email: string | null; name: string; start: string; showed: boolean | null; closed: boolean | null }): Promise<{ ok: boolean }> {
  await requireCoach("/coach/business");
  if (!input.uid || input.uid.length > 120) return { ok: false };
  try {
    await saveOutcome({ booking_uid: input.uid, email: input.email?.toLowerCase().slice(0, 200) ?? null, name: input.name.slice(0, 200), start_at: input.start, showed: input.closed ? true : input.showed, closed: input.showed === false ? false : input.closed });
  } catch (err) {
    console.error("Call outcome save failed", err);
    return { ok: false };
  }
  revalidatePath("/coach/business");
  return { ok: true };
}
