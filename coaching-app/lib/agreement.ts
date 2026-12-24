import { formatDate } from "./dates";

/**
 * Vital Fusion Coaching LLC — Client Onboarding, Informed Consent & Personal Training Agreement.
 * Wording comes from Tyler's existing agreement (Nov 2026), with approved changes: Privacy and data, Coaching package
 * and payment (Section V), Maryland governing law (Section VIII), and on Nov 23, 2026 (to match the website Terms of
 * Service): non-refundable once paid, monthly cancellation by email, refund of the unused portion only if the Coach ends
 * coaching for reasons not caused by the Client, no public photos without written permission, and the Terms/Privacy
 * Policy are part of the agreement. Bump AGREEMENT_VERSION whenever the wording changes.
 * Dec 22, 2026: The 90-Day Challenge uses this same agreement; only the term reads "90 days … (The 90-Day Challenge)".
 * Dec 24, 2026: challenge agreements also carry the 90-day money-back guarantee (CHALLENGE_GUARANTEE). The same conditions are on
 * vitalfusioncoaching.com/challenge and in the website Terms, section 7: change all three together.
 * Have a lawyer review this wording before launch.
 */
export const AGREEMENT_VERSION = "2026-12-24b";
export const AGREEMENT_TITLE = "Client Onboarding, Informed Consent & Personal Training Agreement";
export const COACH_SIGNATURE = { name: "Tyler Kendrick", title: "Owner", company: "Vital Fusion Coaching LLC" };

export const INTRO =
  "This Client Onboarding, Informed Consent, and Personal Training Agreement (“Agreement”) is entered into by and between Vital Fusion Coaching LLC, a limited liability company (“Coach”), and the undersigned individual (“Client”). This Agreement governs the Client’s participation in online personal training and fitness coaching services provided by the Coach. By signing this Agreement, the Client acknowledges that they have read, understood, and voluntarily agreed to all terms and conditions contained herein.";

/** Section I fields. */
export const CONTACT_FIELDS = [
  { key: "fullName", label: "Full name", type: "text", autoComplete: "name" },
  { key: "address", label: "Full address", type: "text", autoComplete: "street-address" },
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
  { key: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
  { key: "dob", label: "Date of birth", type: "date", autoComplete: "bday" },
  { key: "emergencyName", label: "Emergency contact name", type: "text", autoComplete: "off" },
  { key: "emergencyPhone", label: "Emergency contact phone", type: "tel", autoComplete: "off" },
] as const;

export type ContactKey = (typeof CONTACT_FIELDS)[number]["key"];
export type Contact = Record<ContactKey, string>;

/** Section II: Physical Activity Readiness Questionnaire. */
export const PARQ_QUESTIONS = [
  "Has a doctor ever said that you have a heart condition and that you should only do physical activity recommended by a doctor?",
  "Do you feel pain in your chest when you perform physical activity?",
  "In the past month, have you experienced chest pain when not performing physical activity?",
  "Do you lose your balance because of dizziness or have you ever lost consciousness?",
  "Do you have a bone, joint, or musculoskeletal problem (for example, back, knee, hip, or shoulder) that could be made worse by a change in your physical activity?",
  "Are you currently taking any prescribed medications for blood pressure, heart conditions, or other medical issues that may affect exercise participation?",
  "Do you know of any other reason why you should not engage in physical activity or exercise?",
];

export const PARQ_STATEMENT =
  "A YES response to one or more questions may require medical clearance before beginning or continuing exercise participation. I confirm that the information provided above is accurate and complete to the best of my knowledge. I understand that it is my responsibility to inform my coach of any changes in my health status that may affect my ability to safely participate in exercise.";

export type AgreementSection = { id: string; number: string; title: string; paragraphs: string[] };

/**
 * In-house financing. `total` is the full price; an optional down payment (`down`, due `downDue`) comes off first and the
 * rest is split into `payments` equal monthly payments starting `firstDue`. The payments may run past the end of coaching.
 */
export type PaymentPlan = { total: number; payments: number; firstDue: string; down?: number | null; downDue?: string | null };
export type PackageTerms = {
  billing?: "package" | "monthly";
  coachingWeeks: number | null;
  startDate: string | null;
  endDate: string | null;
  /** In-house payment plan for a package (coach Legal tab): the total split into equal monthly payments, no interest. */
  plan?: PaymentPlan | null;
  /** Paid in full (no in-house plan): straight to the Coach, or through an outside lender such as Klarna. */
  payMethod?: "direct" | "financed" | null;
  /** Paid in full: the total price, when Tyler entered one. */
  price?: number | null;
  /** The 90-Day Challenge: the term is written as 90 days instead of weeks. */
  program?: "challenge" | null;
};

/** The down payment in dollars (0 when there isn't one, or it isn't smaller than the total). */
export function planDown(plan: PaymentPlan): number {
  const down = Math.round((Number(plan.down) || 0) * 100) / 100;
  return down > 0 && down < plan.total ? down : 0;
}

/**
 * The payment plan's schedule: the down payment first (when there is one), then equal monthly payments of what's left
 * (the last one absorbs any rounding), on the same day each month.
 */
export function planSchedule(plan: PaymentPlan): { due: string; amount: number; down?: boolean }[] {
  const down = planDown(plan);
  const monthly = monthlySchedule({ ...plan, total: Math.round((plan.total - down) * 100) / 100 });
  return down > 0 ? [{ due: plan.downDue || plan.firstDue, amount: down, down: true }, ...monthly] : monthly;
}

function monthlySchedule(plan: PaymentPlan): { due: string; amount: number }[] {
  const cents = Math.round(plan.total * 100);
  const each = Math.floor(cents / plan.payments);
  const [y, m, d] = plan.firstDue.split("-").map(Number);
  return Array.from({ length: plan.payments }, (_, i) => {
    const month = m - 1 + i;
    const year = y + Math.floor(month / 12);
    const mm = ((month % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(year, mm + 1, 0)).getUTCDate();
    const due = `${year}-${String(mm + 1).padStart(2, "0")}-${String(Math.min(d, lastDay)).padStart(2, "0")}`;
    const amount = i === plan.payments - 1 ? cents - each * (plan.payments - 1) : each;
    return { due, amount: amount / 100 };
  });
}

export function dollars(n: number): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function planParagraph(p: PackageTerms & { plan: PaymentPlan }, length: string, start: string, end: string): string {
  const down = planDown(p.plan);
  const schedule = planSchedule(p.plan).filter((x) => !x.down);
  const allSame = schedule.every((x) => x.amount === schedule[0].amount);
  const list = schedule.map((x, i) => `payment ${i + 1}: ${dollars(x.amount)} due ${formatDate(x.due)}`).join("; ");
  const rest = Math.round((p.plan.total - down) * 100) / 100;
  const upfront = down > 0 ? `The Client will pay ${dollars(down)} up front, due ${formatDate(p.plan.downDue || p.plan.firstDue)} (the “Down Payment”). The Coach agrees to let the Client pay the remaining ${dollars(rest)}` : "The Coach agrees to let the Client pay this total";
  const lastDue = schedule[schedule.length - 1]?.due;
  const pastTerm = lastDue && p.endDate && lastDue > p.endDate ? " The Payment Plan continues after the Term ends: the Client owes every remaining payment on its due date even though coaching services have ended." : "";
  return `The Client is purchasing ${length}, beginning ${start} and ending ${end} (the “Term”), for a total price of ${dollars(p.plan.total)}. ${upfront} in ${p.plan.payments} monthly payments${allSame ? ` of ${dollars(schedule[0].amount)} each` : ""} (the “Payment Plan”), as follows: ${list}.${pastTerm} No interest, finance charge or late fee is added. The Client authorizes the Coach to charge each payment on its due date to the payment method the Client provides and agrees to keep a valid payment method on file. The Client may pay the remaining balance early at any time without penalty. The Client owes the full total price even if the Client stops using the services, pauses, or ends coaching early, and all payments are non-refundable once paid, unless otherwise stated in writing. If a payment is not received within 7 days of its due date, the Coach may pause coaching services until all past-due payments are made. If a payment is still unpaid 30 days after its due date, the entire remaining balance becomes due immediately, and the Coach may end coaching services and take reasonable steps to collect the amount owed. Coaching services end on the end date unless the Client and Coach agree in writing to renew. Any pause, extension or change to the Term or the Payment Plan must be agreed in writing, including by email, and will be recorded in an updated version of this Agreement.`;
}

function packageParagraph(p: PackageTerms): string {
  if (p.billing === "monthly") {
    const start = p.startDate ? formatDate(p.startDate) : "the agreed start date";
    return `The Client is purchasing online coaching on a month-to-month basis, beginning ${start}. Payment is due in advance at the start of each monthly billing period. There is no minimum commitment: the Client may cancel at any time by emailing the Coach at tyler@vitalfusioncoaching.com before their next billing date. After cancellation no further payments will be charged, and coaching services continue through the end of the billing period already paid for. All payments are non-refundable once paid, including the payment for the current billing period, unless otherwise stated in writing. Failure to maintain payment may result in suspension or termination of services. The Coach may also end the monthly arrangement by giving the Client written notice, in which case no further payments will be charged.`;
  }
  const length = `${p.program === "challenge" ? "90 days" : p.coachingWeeks ? `${p.coachingWeeks} week${p.coachingWeeks === 1 ? "" : "s"}` : "the agreed length"} of online coaching${p.program === "challenge" ? " (The 90-Day Challenge)" : ""}`;
  const start = p.startDate ? formatDate(p.startDate) : "the agreed start date";
  const end = p.endDate ? formatDate(p.endDate) : "the agreed end date";
  if (p.plan) return planParagraph({ ...p, plan: p.plan }, length, start, end);
  const price = p.price && p.price > 0 ? `, for a total price of ${dollars(p.price)}` : "";
  if (p.payMethod === "financed") {
    return `The Client is purchasing ${length}, beginning ${start} and ending ${end} (the “Term”)${price}. The Client has chosen to pay for the Term in full through a third-party financing provider (such as Klarna). That financing is a separate agreement between the Client and the provider: the Client’s repayment obligations to the provider continue whether or not the Client uses, pauses or ends coaching, and the Coach is not a party to it. All payments are non-refundable once paid, including if the Client stops using the services or ends coaching early, unless otherwise stated in writing. Coaching services end on the end date unless the Client and Coach agree in writing to renew. Any pause, extension or change to the Term must be agreed in writing, including by email, and will be recorded in an updated version of this Agreement.`;
  }
  if (p.payMethod === "direct") {
    return `The Client is purchasing ${length}, beginning ${start} and ending ${end} (the “Term”)${price}. Payment for the Term is due in full, in advance. All payments are non-refundable once paid, including if the Client stops using the services or ends coaching early, unless otherwise stated in writing. Coaching services end on the end date unless the Client and Coach agree in writing to renew. Any pause, extension or change to the Term must be agreed in writing, including by email, and will be recorded in an updated version of this Agreement.`;
  }
  return `The Client is purchasing ${length}, beginning ${start} and ending ${end} (the “Term”). Payment for the Term is due in advance according to the agreed-upon schedule. Failure to maintain payment may result in suspension or termination of services. All payments are non-refundable once paid, including if the Client stops using the services or ends coaching early, unless otherwise stated in writing. If the Client pays in installments, the Client agrees to pay every installment for the full Term. Coaching services end on the end date unless the Client and Coach agree in writing to renew. Any pause, extension or change to the Term must be agreed in writing, including by email, and will be recorded in an updated version of this Agreement.`;
}

/** The 90-Day Challenge only (Tyler, Dec 24, 2026). */
export const CHALLENGE_GUARANTEE =
  "90-day money-back guarantee. This guarantee is an exception to the non-refundable payment terms above. If the Client follows the plan for the full 90 days and sees no results, the Coach will refund everything the Client paid for The 90-Day Challenge, and the Client will owe no remaining payments for it. To qualify, the Client must: (1) follow the training and nutrition plan and complete 100% of their daily habits; (2) hit their macro targets every day of the challenge; (3) weigh in every day; (4) complete every weekly check-in on time; (5) submit their progress photos every week; (6) attend the scheduled 1:1 calls, which can be rescheduled; and (7) email tyler@vitalfusioncoaching.com to ask for the refund within 14 days after day 90. “No results” means that the Client’s average weight, progress photos and strength are all no better than on day 1. The Coach decides this from what the Client logged and sent during the 90 days. Approved refunds are sent to the way the Client paid within 10 business days. This guarantee is a promise to refund, not a promise of a specific result.";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/**
 * Sections III–VIII, with the client's package filled in. `withParq: false` (the coach's standalone Legal form
 * without health questions) numbers them II–VII and points the health representation at what the client told the coach.
 */
export function agreementSections(p: PackageTerms, opts: { withParq?: boolean } = {}): AgreementSection[] {
  const withParq = opts.withParq !== false;
  const sections = baseSections(p);
  if (withParq) return sections;
  return sections.map((s, i) => ({
    ...s,
    number: ROMAN[i + 1],
    paragraphs: s.id === "health" ? s.paragraphs.map((t) => t.replace("except as disclosed in this Agreement", "except as disclosed to the Coach in writing")) : s.paragraphs,
  }));
}

function baseSections(p: PackageTerms): AgreementSection[] {
  return [
    {
      id: "consent",
      number: "III",
      title: "Informed Consent",
      paragraphs: [
        "The Client understands that the personal training program may include physical activities designed to improve cardiovascular fitness, muscular strength, muscular endurance, flexibility, mobility, and overall body composition. These activities may include aerobic exercise, resistance training using bodyweight or external resistance, and flexibility or mobility exercises.",
        "The Client acknowledges that all coaching services are provided remotely through online platforms and that the Coach is not physically present during training sessions. The Client understands that the Coach cannot observe all movement patterns, equipment usage, or environmental conditions and therefore cannot guarantee safety during exercise performance.",
        "The Client understands that physical activity carries inherent risks that cannot be eliminated regardless of care taken. These risks may include, but are not limited to, muscle strains, ligament or tendon injuries, joint injuries, dizziness, fainting, abnormal blood pressure responses, cardiovascular events, and other injuries. The Client understands that improper technique, inadequate warm-up, excessive exertion, fatigue, or unsafe equipment may increase the likelihood of injury.",
        "The Client voluntarily elects to participate in the fitness program with full knowledge of the risks involved and confirms that participation is entirely voluntary.",
        "The Client understands that participation in regular exercise may provide benefits such as improved cardiovascular health, increased muscular strength and endurance, improved flexibility, reduced body fat, improved blood pressure and cholesterol levels, and enhanced overall physical well-being. The Client acknowledges that results are not guaranteed and depend on individual effort, adherence, recovery, nutrition, and other personal factors.",
      ],
    },
    {
      id: "waiver",
      number: "IV",
      title: "Assumption of Risk and Liability Waiver",
      paragraphs: [
        "The Client expressly assumes all risks associated with participation in physical activity and fitness coaching, whether known or unknown, foreseeable or unforeseeable. The Client understands that injuries may occur despite proper instruction and adherence to safety guidelines.",
        "The Client hereby fully and forever releases, waives, discharges, and holds harmless Vital Fusion Coaching LLC, including its owners, officers, employees, contractors, and agents, from any and all claims, demands, damages, losses, injuries, or causes of action arising out of or related to participation in fitness coaching services, except in cases of gross negligence or willful misconduct.",
      ],
    },
    {
      id: "training",
      number: "V",
      title: "Personal Training Agreement",
      paragraphs: [
        "The Client understands and agrees that Vital Fusion Coaching LLC provides online fitness programming, coaching guidance, accountability support, and general nutrition education. The Coach does not provide medical advice, physical therapy, diagnosis, treatment of medical conditions, or medical nutrition therapy. The Client acknowledges that coaching services are not a substitute for professional medical care and agrees to consult a qualified healthcare professional when appropriate.",
        "The Client accepts full responsibility for their participation in exercise and agrees to exercise within their personal limits. The Client understands that they are solely responsible for selecting appropriate resistance, intensity, and exercise modifications during training sessions. The Client agrees to maintain a safe training environment and use equipment properly.",
        "The Client agrees to promptly notify the Coach of any pain, discomfort, injury, illness, dizziness, unusual symptoms, or changes in physical condition or medication that may affect safe participation. The Client acknowledges that failure to communicate such information may increase the risk of injury.",
        "The Client understands that Vital Fusion Coaching LLC reserves the right to modify exercise programming at any time based on progress, feedback, safety considerations, or limitations disclosed by the Client. The Client acknowledges that modifications are intended to reduce risk and improve effectiveness.",
        `Coaching package and payment. ${packageParagraph(p)}`,
        ...(p.program === "challenge" ? [CHALLENGE_GUARANTEE] : []),
        "Privacy and data. The Client’s personal information, health data, photos and progress information will be kept confidential and will not be sold. To provide coaching services, Vital Fusion Coaching LLC uses service providers that store or process this information on its behalf, including app hosting and data storage, email delivery, and artificial-intelligence tools that help prepare plans and check-in feedback for the Coach’s review. These providers may use the information only to provide their services to the Coach. Information may also be disclosed when required by law. The Coach will not publicly share the Client’s photos, name, story or results (for example as a testimonial or before-and-after) without the Client’s separate written permission. When coaching ends, the Client may ask the Coach to delete their information, except records the Coach must keep for legal or business purposes, such as this signed Agreement.",
        "The Client acknowledges that Vital Fusion Coaching LLC may terminate coaching services if the Client fails to follow safety instructions, provides false or misleading information, fails to pay, or engages in conduct that places themselves or the Coach at unreasonable risk; in those cases no refund is owed. If Vital Fusion Coaching LLC ends coaching services for any other reason, it will refund the unused portion of what the Client paid.",
      ],
    },
    {
      id: "nutrition",
      number: "VI",
      title: "Nutrition Disclaimer",
      paragraphs: [
        "The Client understands that any nutrition-related guidance provided by Vital Fusion Coaching LLC is educational in nature only and is not intended to diagnose, treat, cure, or prevent any disease. The Client acknowledges that the Coach is not a licensed dietitian or medical professional and that all dietary decisions remain the sole responsibility of the Client.",
      ],
    },
    {
      id: "health",
      number: "VII",
      title: "Health Representation",
      paragraphs: [
        "The Client represents that they are in good physical condition and capable of participating in exercise activities, except as disclosed in this Agreement. The Client acknowledges that they have either obtained medical clearance to participate in exercise or have chosen to participate without such clearance at their own risk.",
      ],
    },
    {
      id: "legal",
      number: "VIII",
      title: "Legal Provisions",
      paragraphs: [
        "This Agreement shall be governed by and construed in accordance with the laws of the State of Maryland. Any dispute arising out of or related to this Agreement shall be brought in the state or federal courts located in Maryland.",
        "If any provision of this Agreement is found to be invalid or unenforceable, the remaining provisions shall continue in full force and effect.",
        "This Agreement, together with the Vital Fusion Coaching Terms of Service and Privacy Policy at vitalfusioncoaching.com, constitutes the entire agreement between the parties and supersedes all prior discussions, representations, or agreements, whether written or oral. If this Agreement conflicts with the Terms of Service, this Agreement controls.",
      ],
    },
  ];
}

export const SIGNATURE_STATEMENT =
  "By signing below, the Client acknowledges that they have read this Agreement in its entirety, understand its contents, and voluntarily agree to all terms and conditions contained herein. The Client understands that electronic signatures are legally binding and that this document may not be altered after execution.";

export type ParqAnswers = boolean[];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks Section I. Returns field → message for anything missing or wrong. */
export function validateContact(c: Partial<Contact>): Partial<Record<ContactKey, string>> {
  const errors: Partial<Record<ContactKey, string>> = {};
  for (const f of CONTACT_FIELDS) {
    const v = (c[f.key] || "").trim();
    if (!v) errors[f.key] = `Enter your ${f.label.toLowerCase()}.`;
  }
  if (c.email && !EMAIL_RE.test(c.email.trim())) errors.email = "That email doesn't look right.";
  if (c.dob && !/^\d{4}-\d{2}-\d{2}$/.test(c.dob)) errors.dob = "Pick your date of birth.";
  for (const k of ["phone", "emergencyPhone"] as const) {
    if (c[k] && !/^[\d\s()+.-]{7,25}$/.test(c[k]!.trim())) errors[k] = "That phone number doesn't look right.";
  }
  return errors;
}

/** Age in whole years on a given day (both "YYYY-MM-DD"). */
export function ageOn(dob: string, today: string): number {
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - y;
  if (tm < m || (tm === m && td < d)) age--;
  return age;
}

/** Checks Section II. Every question needs a yes or no; any yes needs an explanation. */
export function validateParq(answers: (boolean | null | undefined)[], explanation: string): string | null {
  if (answers.length !== PARQ_QUESTIONS.length || answers.some((a) => a !== true && a !== false))
    return "Answer yes or no to every question.";
  if (answers.some((a) => a) && !explanation.trim()) return "You answered yes to at least one question, so please explain below.";
  return null;
}

/** The signature must match the client's full name (ignoring case and extra spaces). */
export function signatureMatches(typed: string, fullName: string): boolean {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(typed).length > 1 && norm(typed) === norm(fullName);
}
