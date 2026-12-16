/** Saved content audits (table content_audits). Server only. */
import type { AuditResult } from "./content-ai";
import { db, q } from "./supabase";

export type AuditRow = { id: number; created_at: string; status: "running" | "done" | "failed"; posts_count: number; result: AuditResult | null; error: string | null };

/** A run that never finished (the server stopped) counts as failed after this long. */
export const STALE_MS = 7 * 60 * 1000;

export async function latestAudits(limit = 2): Promise<AuditRow[]> {
  return db<AuditRow[]>(`content_audits?select=*&order=created_at.desc&limit=${limit}`);
}

export async function startAudit(postsCount: number): Promise<number> {
  const rows = await db<{ id: number }[]>("content_audits", { method: "POST", prefer: "return=representation", body: { status: "running", posts_count: postsCount } });
  return rows[0].id;
}

export async function finishAudit(id: number, patch: { result?: AuditResult; error?: string }): Promise<void> {
  await db(`content_audits?id=eq.${q(String(id))}`, { method: "PATCH", prefer: "return=minimal", body: patch.result ? { status: "done", result: patch.result } : { status: "failed", error: (patch.error ?? "It didn't finish.").slice(0, 300) } });
}

export function isRunning(row: AuditRow | undefined, now: Date = new Date()): boolean {
  return Boolean(row && row.status === "running" && now.getTime() - Date.parse(row.created_at) < STALE_MS);
}
