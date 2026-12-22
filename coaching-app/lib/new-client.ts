/**
 * The "Add a client" screen (pure): checks what Tyler entered and turns it into the coaching term and payment terms
 * that go on the agreement. Safe for the browser, so the form can show the same result live.
 */
import { planSchedule, type PackageTerms } from "./agreement";
import { addDays, daysBetween, isIsoDate } from "./dates";

export const PAY_OPTIONS = [
  { value: "full_direct", label: "Paid in full", hint: "They pay you the whole amount up front." },
  { value: "full_financed", label: "Paid in full with Klarna", hint: "You get paid in full; they repay Klarna or another lender." },
  { value: "plan", label: "In-house payment plan", hint: "Monthly payments to you. Can run longer than the coaching." },
  { value: "deposit_plan", label: "Money down + payment plan", hint: "Some up front, the rest in monthly payments to you." },
] as const;
export type PayOption = (typeof PAY_OPTIONS)[number]["value"];

export type NewClientInput = {
  name: string;
  email: string;
  phone: string;
  kind: "package" | "monthly";
  start: string;
  length: string;
  unit: "weeks" | "months";
  /** Optional: type over the worked-out end date. */
  end: string;
  pay: PayOption;
  price: string;
  down: string;
  downDue: string;
  payments: string;
  firstDue: string;
  note: string;
};
export type NewClientErrors = Partial<Record<keyof NewClientInput, string>>;
export type NewClient = {
  full_name: string;
  email: string;
  phone: string | null;
  billing: "package" | "monthly";
  coaching_weeks: number | null;
  start_date: string;
  end_date: string | null;
  pay_method: "direct" | "financed" | null;
  price_total: number | null;
  plan_total: number | null;
  plan_payments: number | null;
  plan_first_due: string | null;
  plan_down: number | null;
  plan_down_due: string | null;
  note: string | null;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const money = (s: string) => Math.round(Number(String(s).replace(/[$,\s]/g, "")) * 100) / 100;

/** Start + N months, minus a day: Dec 21 + 6 months ends Jun 20. Clamps to the month's last day. */
export function endAfterMonths(start: string, months: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const total = m - 1 + months;
  const year = y + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return addDays(`${year}-${String(month + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`, -1);
}

/** The end date the length works out to (before any typed-over end date), or "" while the inputs aren't usable yet. */
export function workedOutEnd(start: string, length: string, unit: "weeks" | "months"): string {
  const n = Number(length);
  if (!isIsoDate(start) || !Number.isInteger(n) || n < 1) return "";
  return unit === "months" ? endAfterMonths(start, n) : addDays(start, n * 7 - 1);
}

export function parseNewClient(i: NewClientInput, today: string): { client?: NewClient; errors: NewClientErrors } {
  const errors: NewClientErrors = {};
  const name = i.name.trim().replace(/\s+/g, " ");
  const email = i.email.trim().toLowerCase();
  const phone = i.phone.trim();
  if (name.length < 2 || name.length > 120) errors.name = "Enter their full name.";
  if (!EMAIL.test(email) || email.length > 200) errors.email = "Enter the email to send the agreement to.";
  if (phone && !/^[\d\s()+.-]{7,25}$/.test(phone)) errors.phone = "That phone number doesn't look right.";
  if (!isIsoDate(i.start)) errors.start = "Pick the day coaching starts.";

  const base = { full_name: name, email, phone: phone || null, start_date: i.start, note: i.note.trim().slice(0, 2000) || null };
  const none = { pay_method: null, price_total: null, plan_total: null, plan_payments: null, plan_first_due: null, plan_down: null, plan_down_due: null };
  if (i.kind === "monthly") {
    if (Object.keys(errors).length) return { errors };
    return { errors, client: { ...base, ...none, billing: "monthly", coaching_weeks: null, end_date: null } };
  }

  // Length of coaching.
  const n = Number(i.length);
  const maxLen = i.unit === "months" ? 60 : 260;
  if (!Number.isInteger(n) || n < 1 || n > maxLen) errors.length = `Enter a whole number of ${i.unit}.`;
  let end = "";
  if (!errors.start && !errors.length) {
    end = i.end.trim() || workedOutEnd(i.start, i.length, i.unit);
    if (!isIsoDate(end) || end <= i.start) errors.end = "The end date needs to be after the start date.";
  }

  // How they're paying.
  const price = money(i.price);
  const hasPrice = i.price.trim() !== "";
  const isPlan = i.pay === "plan" || i.pay === "deposit_plan";
  if (hasPrice || isPlan) {
    if (!Number.isFinite(price) || price < 1 || price > 100000) errors.price = isPlan ? "Enter the total price of the program." : "Enter the price, or leave it empty.";
  }
  let plan: Pick<NewClient, "plan_total" | "plan_payments" | "plan_first_due" | "plan_down" | "plan_down_due"> = { plan_total: null, plan_payments: null, plan_first_due: null, plan_down: null, plan_down_due: null };
  if (isPlan) {
    const payments = Number(i.payments);
    if (!Number.isInteger(payments) || payments < 2 || payments > 36) errors.payments = "Use 2 to 36 monthly payments.";
    if (!isIsoDate(i.firstDue)) errors.firstDue = "Pick the date of the first monthly payment.";
    let down: number | null = null;
    let downDue: string | null = null;
    if (i.pay === "deposit_plan") {
      down = money(i.down);
      downDue = i.downDue.trim() || today;
      if (!Number.isFinite(down) || down <= 0) errors.down = "Enter how much they're paying up front.";
      else if (!errors.price && down >= price) errors.down = "The money down has to be less than the total.";
      if (!isIsoDate(downDue)) errors.downDue = "Pick the date the money down is due.";
      else if (!errors.firstDue && i.firstDue < downDue) errors.firstDue = "The first monthly payment can't be before the money down.";
    }
    plan = { plan_total: price, plan_payments: payments, plan_first_due: i.firstDue, plan_down: down, plan_down_due: downDue };
  }
  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    client: {
      ...base,
      billing: "package",
      coaching_weeks: Math.max(1, Math.round((daysBetween(i.start, end) + 1) / 7)),
      end_date: end,
      pay_method: isPlan ? null : i.pay === "full_financed" ? "financed" : "direct",
      price_total: isPlan ? null : hasPrice ? price : null,
      ...plan,
    },
  };
}

/** The same terms in the shape the agreement text is written from. */
export function termsOf(c: NewClient, program: "challenge" | null = null): PackageTerms {
  const plan = c.plan_total && c.plan_payments && c.plan_first_due ? { total: c.plan_total, payments: c.plan_payments, firstDue: c.plan_first_due, down: c.plan_down, downDue: c.plan_down_due } : null;
  return { billing: c.billing, coachingWeeks: c.coaching_weeks, startDate: c.start_date, endDate: c.end_date, plan, payMethod: c.pay_method, price: c.price_total, program };
}

/** Plain-words summary of the money side, for the review screen: every payment with its date. */
export function paymentLines(c: NewClient): { label: string; amount: number | null; due: string | null }[] {
  if (c.billing === "monthly") return [{ label: "Month to month, paid at the start of each month", amount: null, due: null }];
  const t = termsOf(c);
  if (!t.plan) return [{ label: c.pay_method === "financed" ? "Paid in full through Klarna or another lender" : "Paid in full, up front", amount: c.price_total, due: null }];
  let k = 0;
  return planSchedule(t.plan).map((s) => ({ label: s.down ? "Money down" : `Payment ${++k} of ${c.plan_payments}`, amount: s.amount, due: s.due }));
}
