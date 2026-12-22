/**
 * Google Drive, through a small Google Apps Script web app that Tyler deployed under his own Google account
 * (docs/google-drive-setup.md has the script and steps). The script only works inside two folders, "Clients" and
 * "Clients 90 Day Challenge": make a folder, save a PDF into one, list one. Env: DRIVE_WEBHOOK_URL + DRIVE_WEBHOOK_SECRET.
 * Without them every call returns null and the rest of the flow carries on.
 */
export function driveConfigured(): boolean {
  return Boolean(process.env.DRIVE_WEBHOOK_URL && process.env.DRIVE_WEBHOOK_SECRET);
}

async function call<T>(body: Record<string, unknown>, timeoutMs = 25_000): Promise<T | null> {
  const url = process.env.DRIVE_WEBHOOK_URL;
  const secret = process.env.DRIVE_WEBHOOK_SECRET;
  if (!url || !secret) return null;
  // Apps Script answers a POST with a redirect to the result; fetch follows it.
  const res = await fetch(url, { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, secret }), redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  let data: { ok?: boolean; error?: string } & Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Google Drive answered ${res.status} with something that isn't JSON (is the script deployed for "Anyone"?)`);
  }
  if (!data.ok) throw new Error(`Google Drive: ${data.error ?? "unknown error"}`);
  return data as T;
}

/** A folder name Drive will take as is: the client's name without slashes or odd characters. */
export function folderName(fullName: string): string {
  return fullName.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "New client";
}

/**
 * Makes (or finds, if one with that exact name exists) the client's folder: inside "Clients", or inside "Clients 90 Day
 * Challenge" for challengers. Challengers use their own action name, so an older script refuses ("Unknown action")
 * instead of quietly putting them in "Clients".
 */
export async function createClientFolder(fullName: string, program: string | null | undefined): Promise<{ id: string; url: string } | null> {
  const r = await call<{ id: string; url: string }>({ action: program === "challenge" ? "challenge-folder" : "folder", name: folderName(fullName) });
  return r && typeof r.id === "string" ? { id: r.id, url: String(r.url ?? "") } : null;
}

/** Saves a PDF into a client's folder. */
export async function savePdfToFolder(folderId: string, filename: string, bytes: Uint8Array): Promise<{ url: string } | null> {
  const r = await call<{ url: string }>({ action: "pdf", folderId, filename: filename.replace(/[\\/:*?"<>|]/g, " ").slice(0, 150), base64: Buffer.from(bytes).toString("base64") });
  return r ? { url: String(r.url ?? "") } : null;
}

/** True when the script Tyler deployed is an older version that doesn't know what was asked. */
export const isOldScript = (err: unknown) => /Unknown action/i.test(err instanceof Error ? err.message : String(err));

export type DriveFile = { name: string; url: string; type: string; updated: string | null };

/** What's in a client's folder, newest first. Needs the script version with the "list" action (docs/google-drive-setup.md). */
export async function listFolder(folderId: string): Promise<DriveFile[] | null> {
  const r = await call<{ files: DriveFile[] }>({ action: "list", folderId }, 12_000);
  return r ? (Array.isArray(r.files) ? r.files : []) : null;
}

/** Quick check that the script answers and the password matches. null = didn't answer in time (unknown). Never throws. */
export async function pingDrive(): Promise<{ ok: boolean | null; error?: string; /** The script knows the challenge folder. */ challenge?: boolean }> {
  if (!driveConfigured()) return { ok: null };
  try {
    const r = await call<{ ok: boolean; challenge?: boolean }>({ action: "ping" }, 5_000);
    return { ok: true, challenge: Boolean(r?.challenge) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/timeout|aborted/i.test(message)) return { ok: null };
    // An older copy of the script doesn't know "ping" but did check the password, so it's working.
    if (isOldScript(err)) return { ok: true, challenge: false };
    return { ok: false, error: message.replace(/^Google Drive: /, "").slice(0, 120) };
  }
}
