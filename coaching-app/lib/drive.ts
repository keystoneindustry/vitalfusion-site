/**
 * Google Drive, through a small Google Apps Script web app that Tyler deployed under his own Google account
 * (docs/google-drive-setup.md has the script and steps). The script can only do two things inside his
 * "Clients" folder: make a folder, and save a PDF into one. Env: DRIVE_WEBHOOK_URL + DRIVE_WEBHOOK_SECRET.
 * Without them every call returns null and the rest of the flow carries on.
 */
export function driveConfigured(): boolean {
  return Boolean(process.env.DRIVE_WEBHOOK_URL && process.env.DRIVE_WEBHOOK_SECRET);
}

async function call<T>(body: Record<string, unknown>): Promise<T | null> {
  const url = process.env.DRIVE_WEBHOOK_URL;
  const secret = process.env.DRIVE_WEBHOOK_SECRET;
  if (!url || !secret) return null;
  // Apps Script answers a POST with a redirect to the result; fetch follows it.
  const res = await fetch(url, { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body, secret }), redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(25_000) });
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

/** Makes (or finds, if one with that exact name exists) the client's folder inside "Clients". */
export async function createClientFolder(fullName: string): Promise<{ id: string; url: string } | null> {
  const r = await call<{ id: string; url: string }>({ action: "folder", name: folderName(fullName) });
  return r && typeof r.id === "string" ? { id: r.id, url: String(r.url ?? "") } : null;
}

/** Saves a PDF into a client's folder. */
export async function savePdfToFolder(folderId: string, filename: string, bytes: Uint8Array): Promise<{ url: string } | null> {
  const r = await call<{ url: string }>({ action: "pdf", folderId, filename: filename.replace(/[\\/:*?"<>|]/g, " ").slice(0, 150), base64: Buffer.from(bytes).toString("base64") });
  return r ? { url: String(r.url ?? "") } : null;
}
