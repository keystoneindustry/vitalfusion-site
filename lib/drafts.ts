// Unfinished coaching applications (partial leads). Saved in the coaching app's Supabase (project
// bcwytsuqudwghxctxoef, table application_drafts) through token-checked functions, the same way as
// lib/funnel.ts. The "finish your application" emails link to /apply?resume=<draft id>, which loads
// the answers back. Works on preview deployments too, so the flow can be tested before going live.

import type { PartialApplication } from "./application";

const URL_ = process.env.FUNNEL_SUPABASE_URL || "https://bcwytsuqudwghxctxoef.supabase.co";
const KEY = process.env.FUNNEL_SUPABASE_KEY || "sb_publishable_OS3v8A4s959sEhvBx-aHZw_soV8aCHN";

export interface Draft {
  id: string;
  email: string;
  name: string | null;
  source: string | null;
  step: number;
  answers: Partial<PartialApplication>;
  completed: boolean;
  coach_alert_id: string | null;
  created_at: string;
}

export function draftsEnabled(): boolean {
  return Boolean(process.env.FUNNEL_TOKEN);
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: process.env.FUNNEL_TOKEN, ...args }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Draft ${fn} failed ${res.status}: ${text.slice(0, 200)}`);
  return JSON.parse(text) as T;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isDraftId = (id: unknown): id is string => typeof id === "string" && UUID.test(id);

/** Creates (no id) or updates a draft; returns its id. */
export async function saveDraft(id: string | null, a: PartialApplication, step: number): Promise<string | null> {
  if (!draftsEnabled()) return null;
  return rpc<string | null>("save_application_draft", {
    p_id: id,
    p_email: a.email,
    p_name: a.fullName,
    p_source: a.source ?? "",
    p_step: step,
    p_answers: a,
  });
}

export async function getDraft(id: string): Promise<Draft | null> {
  if (!draftsEnabled() || !isDraftId(id)) return null;
  return rpc<Draft | null>("get_application_draft", { p_id: id });
}

export async function markDraft(id: string, opts: { completed?: boolean; coachAlertId?: string }): Promise<void> {
  if (!draftsEnabled() || !isDraftId(id)) return;
  await rpc<boolean>("mark_application_draft", {
    p_id: id,
    p_completed: Boolean(opts.completed),
    p_coach_alert_id: opts.coachAlertId ?? null,
  });
}
