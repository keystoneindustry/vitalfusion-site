"use server";

import { revalidatePath } from "next/cache";
import { requireCoach } from "@/lib/auth";
import { setSetting } from "@/lib/settings";

export type SettingsState = { saved?: boolean; error?: string };

function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export async function saveSettingsAction(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireCoach("/coach/settings");
  const values: Record<string, string> = {};
  // Only what the form still shows. (The pre-call video link is saved from the Business tab.)
  const keys = ["welcome_video_url", "kickoff_link", "checkin_link"] as const;
  for (const key of keys) values[key] = String(form.get(key) || "").trim().slice(0, 500);

  if (values.welcome_video_url && !isHttpUrl(values.welcome_video_url)) return { error: "The welcome video link isn't a web address." };
  if (!isHttpUrl(values.kickoff_link) || !isHttpUrl(values.checkin_link)) return { error: "Both booking links need to be web addresses." };

  for (const key of keys) await setSetting(key, values[key]);
  revalidatePath("/coach/settings");
  return { saved: true };
}

