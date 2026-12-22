/**
 * Standalone agreements (coach → Legal): Tyler emails a signing link to someone who is NOT an app client (he coaches them
 * in another app). They sign on a public page keyed by an unguessable token; the signed PDF is stored and emailed to both.
 * Table `legal_requests`; PDFs in the private `agreements` bucket under `legal/`.
 */
import { cache } from "react";
import { randomBytes } from "node:crypto";
import { db, q } from "./supabase";
import { dollars, planDown, planSchedule, type Contact, type PackageTerms } from "./agreement";
import { formatDate } from "./dates";

export type LegalRequest = {
  id: string;
  token: string;
  full_name: string;
  email: string;
  phone: string | null;
  billing: "package" | "monthly";
  coaching_weeks: number | null;
  start_date: string;
  end_date: string | null;
  include_parq: boolean;
  plan_total: number | string | null;
  plan_payments: number | null;
  plan_first_due: string | null;
  /** Paid in full: 'direct' or 'financed' (an outside lender such as Klarna). Null on older agreements and payment plans. */
  pay_method?: "direct" | "financed" | null;
  price_total?: number | string | null;
  /** In-house plan: money paid up front before the monthly payments. */
  plan_down?: number | string | null;
  plan_down_due?: string | null;
  /** 'challenge' = The 90-Day Challenge (its own tab); null = regular coaching. */
  program?: "challenge" | null;
  /** The client's folder in Google Drive (Fitness Coaching → Clients), once created. */
  drive_folder_id?: string | null;
  drive_folder_url?: string | null;
  status: "sent" | "signed";
  last_sent_at: string;
  opened_at: string | null;
  version: string | null;
  contact: Contact | null;
  parq: boolean[] | null;
  parq_any_yes: boolean | null;
  parq_explanation: string | null;
  signed_name: string | null;
  signed_at: string | null;
  signer_ip: string | null;
  pdf_path: string | null;
  created_at: string;
};

export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export function isToken(s: string): boolean {
  return /^[A-Za-z0-9_-]{20,64}$/.test(s);
}

export function packageOf(r: Pick<LegalRequest, "billing" | "coaching_weeks" | "start_date" | "end_date" | "plan_total" | "plan_payments" | "plan_first_due" | "plan_down" | "plan_down_due" | "pay_method" | "price_total" | "program">): PackageTerms {
  const plan = r.plan_total && r.plan_payments && r.plan_first_due ? { total: Number(r.plan_total), payments: r.plan_payments, firstDue: r.plan_first_due, down: r.plan_down ? Number(r.plan_down) : null, downDue: r.plan_down_due ?? null } : null;
  return { billing: r.billing, coachingWeeks: r.coaching_weeks, startDate: r.start_date, endDate: r.end_date, plan, payMethod: plan ? null : (r.pay_method ?? null), price: r.price_total ? Number(r.price_total) : null, program: r.program ?? null };
}

/** "Payment plan: $1,200.00 in 4 × $300.00, first due Dec 1" for the Legal list. */
export function planSummary(r: Pick<LegalRequest, "plan_total" | "plan_payments" | "plan_first_due" | "plan_down" | "plan_down_due" | "pay_method" | "price_total">): string | null {
  if (!r.plan_total || !r.plan_payments || !r.plan_first_due) {
    if (!r.pay_method) return null;
    return `Paid in full${r.price_total ? ` (${dollars(Number(r.price_total))})` : ""}${r.pay_method === "financed" ? " through outside financing" : ""}`;
  }
  const plan = { total: Number(r.plan_total), payments: r.plan_payments, firstDue: r.plan_first_due, down: r.plan_down ? Number(r.plan_down) : null, downDue: r.plan_down_due ?? null };
  const monthly = planSchedule(plan).filter((x) => !x.down);
  const down = planDown(plan);
  return `In-house plan: ${dollars(plan.total)} total${down ? `, ${dollars(down)} up front` : ""}, then ${r.plan_payments} payments of ${dollars(monthly[0].amount)}, first due ${formatDate(r.plan_first_due, false)}`;
}

/** Cached per page view: the sidebar count and the Legal / Home pages share one read. */
export const listLegalRequests = cache(async (): Promise<LegalRequest[]> => {
  return db<LegalRequest[]>("legal_requests?select=*&order=created_at.desc&limit=200");
});

export async function getLegalRequest(id: string): Promise<LegalRequest | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = await db<LegalRequest[]>(`legal_requests?select=*&id=eq.${q(id)}&limit=1`);
  return rows[0] ?? null;
}

export async function getLegalByToken(token: string): Promise<LegalRequest | null> {
  if (!isToken(token)) return null;
  const rows = await db<LegalRequest[]>(`legal_requests?select=*&token=eq.${q(token)}&limit=1`);
  return rows[0] ?? null;
}

export async function insertLegalRequest(r: {
  full_name: string;
  email: string;
  phone: string | null;
  billing: "package" | "monthly";
  coaching_weeks: number | null;
  start_date: string;
  end_date: string | null;
  include_parq: boolean;
  plan_total?: number | null;
  plan_payments?: number | null;
  plan_first_due?: string | null;
  plan_down?: number | null;
  plan_down_due?: string | null;
  pay_method?: "direct" | "financed" | null;
  price_total?: number | null;
  program?: "challenge" | null;
}): Promise<LegalRequest> {
  const rows = await db<LegalRequest[]>("legal_requests", { method: "POST", prefer: "return=representation", body: { ...r, token: newToken() } });
  return rows[0];
}

export async function updateLegalRequest(id: string, patch: Partial<LegalRequest>): Promise<void> {
  await db(`legal_requests?id=eq.${q(id)}`, { method: "PATCH", prefer: "return=minimal", body: patch });
}

/** Marks it signed only if it wasn't already (so a double tap can't sign twice). Returns false if someone got there first. */
export async function markSigned(id: string, patch: Partial<LegalRequest>): Promise<boolean> {
  const rows = await db<{ id: string }[]>(`legal_requests?id=eq.${q(id)}&status=eq.sent&select=id`, {
    method: "PATCH",
    prefer: "return=representation",
    body: { ...patch, status: "signed" },
  });
  return rows.length > 0;
}

export async function deleteLegalRequest(id: string): Promise<void> {
  await db(`legal_requests?id=eq.${q(id)}`, { method: "DELETE", prefer: "return=minimal" });
}
