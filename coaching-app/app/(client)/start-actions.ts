"use server";

import { revalidatePath } from "next/cache";
import { requireClient } from "@/lib/auth";
import { updateClient } from "@/lib/clients";
import { isTickKey, setTick } from "@/lib/start";

/** Ticks or unticks one item of the start checklist. Saved on the client, so it follows them across devices. */
export async function setTickAction(key: string, on: boolean): Promise<{ ok: boolean }> {
  const { client } = await requireClient("/");
  if (typeof key !== "string" || !isTickKey(key)) return { ok: false };
  await updateClient(client.id, { start_ticks: setTick(client.start_ticks ?? {}, key, on === true) });
  revalidatePath("/");
  revalidatePath("/guide");
  return { ok: true };
}
