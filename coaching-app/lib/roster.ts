/**
 * The Clients tab (pure): who Tyler is coaching, built from signed agreements (Legal tab) and the payments that match
 * them. Since coaching moved to Trainerize, a signed agreement is the portal's record that someone is a client.
 */
import { planSchedule } from "./agreement";
import { addDays, daysBetween } from "./dates";
import type { Pay } from "./revenue";

export type RosterInput = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  billing: "package" | "monthly";
  coaching_weeks: number | null;
  start_date: string;
  end_date: string | null;
  plan_total: number | string | null;
  plan_payments: number | null;
  plan_first_due: string | null;
  plan_down?: number | string | null;
  plan_down_due?: string | null;
  signed_at: string | null;
  /** Added by hand on the Clients tab (no signed agreement in the portal). */
  manual?: boolean;
  /** 'challenge' = in The 90-Day Challenge (listed on its own tab). */
  program?: "challenge" | null;
};
/** Tyler's note on a client plus any changes he made to their term (those win over the agreement's dates). */
export type RosterNote = { legal_id: string; ended_on: string | null; note: string | null; billing?: "package" | "monthly" | null; coaching_weeks?: number | null; start_date?: string | null; end_date?: string | null; hidden?: boolean | null };
export type Instalment = { due: string; amount: number; state: "paid" | "due" | "late" | "upcoming"; /** The up-front payment before the monthly ones. */ down?: boolean };
export type RosterClient = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  billing: "package" | "monthly";
  weeks: number | null;
  program: "challenge" | null;
  /** True when Tyler added them by hand; false when they came from a signed agreement. */
  manual: boolean;
  /** True when Tyler changed the term of an agreement-based client. */
  edited: boolean;
  start: string;
  /** Last day of coaching: the package's end date, or the day Tyler marked a monthly client as ended. */
  end: string | null;
  status: "upcoming" | "active" | "ending" | "ended";
  /** "Week 5 of 12", "Week 9 · monthly", "Starts Jan 4". */
  progress: string;
  daysLeft: number | null;
  paid: number;
  lastPaid: string | null;
  payments: Pay[];
  plan: { total: number; schedule: Instalment[]; next: Instalment | null; behind: number } | null;
  /** Monthly clients: no matching payment for 35+ days. */
  paymentLate: boolean;
  note: string | null;
};
export type Roster = {
  clients: RosterClient[];
  active: number;
  ending: RosterClient[];
  /** Instalments due in the next 7 days or already late. */
  paymentsDue: { client: RosterClient; instalment: Instalment }[];
  /** Recent payments from people with no signed agreement. */
  unmatched: Pay[];
  /** What active monthly clients paid in their latest payment, added up. */
  monthlyRecurring: number;
};

const norm = (s: string | null | undefined) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const day = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 10);

/** Does this payment belong to this person? Same email, or the same full name (payers often use another email). */
export function paidBy(p: Pay, person: { email: string; name: string }): boolean {
  if (p.email && person.email && norm(p.email) === norm(person.email)) return true;
  const name = norm(person.name);
  return name.includes(" ") && norm(p.who) === name;
}

/** A payment plan's instalments marked paid in order, from the money that has come in. */
export function instalments(plan: { total: number; payments: number; firstDue: string; down?: number | null; downDue?: string | null }, paid: number, today: string): Instalment[] {
  let left = Math.round(paid * 100);
  return planSchedule(plan).map((s) => {
    const cents = Math.round(s.amount * 100);
    // A few dollars short still counts (card fees, rounding).
    if (left >= cents - 100) {
      left -= cents;
      return { due: s.due, amount: s.amount, down: s.down, state: "paid" as const };
    }
    return { due: s.due, amount: s.amount, down: s.down, state: s.due < today ? ("late" as const) : s.due <= addDays(today, 7) ? ("due" as const) : ("upcoming" as const) };
  });
}

export function buildRoster(signed: RosterInput[], notes: RosterNote[], pays: Pay[], today: string, endingDays = 14): Roster {
  const noteOf = new Map(notes.map((n) => [n.legal_id, n]));
  // Tyler's own changes to a term win over what the agreement says; removed clients drop out.
  const rows = signed
    .filter((r) => !noteOf.get(r.id)?.hidden)
    .map((r) => {
      const n = noteOf.get(r.id);
      const billing = n?.billing ?? r.billing;
      return {
        ...r,
        billing,
        start_date: n?.start_date ?? r.start_date,
        coaching_weeks: billing === "monthly" ? null : (n?.coaching_weeks ?? r.coaching_weeks),
        end_date: billing === "monthly" ? null : (n?.end_date ?? r.end_date),
        edited: Boolean(n && (n.billing || n.start_date || n.end_date || n.coaching_weeks)),
      };
    });
  // Someone who renewed has two records: the newest is their current one. No email (added by hand) = always their own row.
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of [...rows].sort((a, b) => a.start_date.localeCompare(b.start_date))) latest.set(norm(r.email) || `id:${r.id}`, r);
  const matched = new Set<string>();

  const clients: RosterClient[] = [...latest.values()].map((r) => {
    const n = noteOf.get(r.id);
    const mine = pays.filter((p) => p.amount > 0 && paidBy(p, { email: r.email, name: r.full_name }) && day(p.created) >= addDays(r.start_date, -30)).sort((a, b) => b.created - a.created);
    for (const p of mine) matched.add(p.id);
    const paid = Math.round(mine.reduce((s, p) => s + p.amount, 0) * 100) / 100;
    const end = n?.ended_on ?? r.end_date;
    const daysLeft = end ? daysBetween(today, end) : null;
    const status: RosterClient["status"] = r.start_date > today ? "upcoming" : daysLeft !== null && daysLeft < 0 ? "ended" : daysLeft !== null && daysLeft <= endingDays ? "ending" : "active";
    const week = Math.floor(daysBetween(r.start_date, today) / 7) + 1;
    const progress =
      status === "upcoming" ? "Not started yet" : status === "ended" ? "Finished" : r.billing === "monthly" ? `Week ${week} · monthly` : r.coaching_weeks ? `Week ${Math.min(week, r.coaching_weeks)} of ${r.coaching_weeks}` : `Week ${week}`;
    const planTerms = r.plan_total && r.plan_payments && r.plan_first_due ? { total: Number(r.plan_total), payments: r.plan_payments, firstDue: r.plan_first_due, down: r.plan_down ? Number(r.plan_down) : null, downDue: r.plan_down_due ?? null } : null;
    const schedule = planTerms ? instalments(planTerms, paid, today) : null;
    const lastPaid = mine[0] ? day(mine[0].created) : null;
    return {
      id: r.id,
      name: r.full_name,
      email: r.email,
      phone: r.phone,
      billing: r.billing,
      weeks: r.coaching_weeks,
      program: r.program ?? null,
      manual: Boolean(r.manual),
      edited: r.edited,
      start: r.start_date,
      end,
      status,
      progress,
      daysLeft,
      paid,
      lastPaid,
      payments: mine.slice(0, 12),
      plan: schedule && planTerms ? { total: planTerms.total, schedule, next: schedule.find((s) => s.state !== "paid") ?? null, behind: Math.round(schedule.filter((s) => s.state === "late").reduce((s, x) => s + x.amount, 0) * 100) / 100 } : null,
      paymentLate: r.billing === "monthly" && (status === "active" || status === "ending") && daysBetween(r.start_date, today) > 35 && (!lastPaid || daysBetween(lastPaid, today) > 35),
      note: n?.note ?? null,
    };
  });

  const order = { ending: 0, active: 1, upcoming: 2, ended: 3 } as const;
  clients.sort((a, b) => order[a.status] - order[b.status] || (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999) || a.name.localeCompare(b.name));
  const current = clients.filter((c) => c.status === "active" || c.status === "ending");
  const cutoff = addDays(today, -60);
  return {
    clients,
    active: current.length,
    ending: clients.filter((c) => c.status === "ending"),
    // Payment plans can outlast the coaching, so finished clients with payments left are still chased.
    paymentsDue: clients.filter((c) => c.status !== "upcoming").flatMap((c) => (c.plan?.schedule ?? []).filter((s) => s.state === "due" || s.state === "late").map((instalment) => ({ client: c, instalment }))).sort((a, b) => a.instalment.due.localeCompare(b.instalment.due)),
    unmatched: pays.filter((p) => p.amount > 0 && !matched.has(p.id) && day(p.created) >= cutoff).sort((a, b) => b.created - a.created).slice(0, 12),
    monthlyRecurring: Math.round(current.filter((c) => c.billing === "monthly" && !c.paymentLate).reduce((s, c) => s + (c.payments[0]?.amount ?? 0), 0) * 100) / 100,
  };
}

export type ComingMonth = { month: string; label: string; plans: number; monthly: number; total: number };
export type MoneyComing = {
  /** Plan payments already past due. */
  late: number;
  /** Everything still owed on payment plans, late included. */
  owed: number;
  /** The next `months` calendar months, this month first: plan payments falling due plus what monthly clients pay. */
  months: ComingMonth[];
  /** Every unpaid plan payment, soonest first. */
  upcoming: { name: string; clientId: string; due: string; amount: number; state: Instalment["state"]; down: boolean }[];
};

/**
 * Money still to come in (pure): unpaid payment-plan instalments by month, plus the expected monthly-client income
 * (their latest payment each, for as long as they haven't cancelled). Paid-in-full packages add nothing: that money is in.
 */
export function moneyComing(r: Roster, today: string, months = 6): MoneyComing {
  const upcoming = r.clients
    .flatMap((c) => (c.plan?.schedule ?? []).filter((s) => s.state !== "paid").map((s) => ({ name: c.name, clientId: c.id, due: s.due, amount: s.amount, state: s.state, down: Boolean(s.down) })))
    .sort((a, b) => a.due.localeCompare(b.due));
  const [y, m] = today.split("-").map(Number);
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return d.toISOString().slice(0, 7);
  });
  const monthlyClients = r.clients.filter((c) => c.billing === "monthly" && (c.status === "active" || c.status === "ending") && !c.paymentLate && c.payments[0]);
  const round = (n: number) => Math.round(n * 100) / 100;
  const out: ComingMonth[] = keys.map((k, i) => {
    // Late payments are counted in the current month: that's when they'd be collected.
    const plans = upcoming.filter((u) => (i === 0 ? u.due.slice(0, 7) <= k : u.due.slice(0, 7) === k)).reduce((s, u) => s + u.amount, 0);
    // A monthly client counts for a month unless they've already paid in it (this month) or their last day comes before it.
    const monthly = monthlyClients.filter((c) => (!c.end || c.end.slice(0, 7) >= k) && !(i === 0 && c.lastPaid && c.lastPaid.slice(0, 7) === k)).reduce((s, c) => s + c.payments[0].amount, 0);
    return { month: k, label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${k}-15T12:00:00Z`)), plans: round(plans), monthly: round(monthly), total: round(plans + monthly) };
  });
  return { late: round(upcoming.filter((u) => u.state === "late").reduce((s, u) => s + u.amount, 0)), owed: round(upcoming.reduce((s, u) => s + u.amount, 0)), months: out, upcoming };
}

/** Where a number stands against a monthly goal, and whether it's on pace for the day of the month. */
export function pace(value: number, goal: number, today: string): { pct: number; expected: number; onPace: boolean; left: number } {
  const [y, m, d] = today.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const expected = Math.round(((goal * d) / daysInMonth) * 100) / 100;
  return { pct: goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0, expected, onPace: value >= expected, left: Math.max(0, Math.round((goal - value) * 100) / 100) };
}
