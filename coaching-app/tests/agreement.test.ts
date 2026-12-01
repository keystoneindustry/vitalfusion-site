import assert from "node:assert/strict";
import { agreementSections } from "../lib/agreement";

// Standalone Legal form without the health questions: sections renumber II–VII and no dangling PAR-Q reference.
const pkg = { billing: "package" as const, coachingWeeks: 12, startDate: "2026-12-01", endDate: "2027-02-22" };
const without = agreementSections(pkg, { withParq: false });
assert.deepEqual(without.map((s) => s.number), ["II", "III", "IV", "V", "VI", "VII"]);
assert.ok(without.find((s) => s.id === "health")!.paragraphs[0].includes("disclosed to the Coach in writing"));
assert.deepEqual(agreementSections(pkg).map((s) => s.number), ["III", "IV", "V", "VI", "VII", "VIII"]);
assert.ok(agreementSections(pkg).find((s) => s.id === "health")!.paragraphs[0].includes("disclosed in this Agreement"));
console.log("legal sections ok");

// Payment plan: equal payments, last one absorbs rounding, same day each month (clamped to month end).
{
  const { planSchedule } = await import("../lib/agreement");
  assert.deepEqual(planSchedule({ total: 1000, payments: 3, firstDue: "2027-01-31" }), [
    { due: "2027-01-31", amount: 333.33 },
    { due: "2027-02-28", amount: 333.33 },
    { due: "2027-03-31", amount: 333.34 },
  ]);
  assert.deepEqual(planSchedule({ total: 1200, payments: 4, firstDue: "2026-12-01" }).map((s) => s.due), ["2026-12-01", "2027-01-01", "2027-02-01", "2027-03-01"]);
  const plan = agreementSections({ ...pkg, plan: { total: 1200, payments: 4, firstDue: "2026-12-01" } }, { withParq: false });
  const text = plan.find((s) => s.paragraphs.some((p) => p.startsWith("Coaching package and payment")))!.paragraphs.join(" ");
  assert.match(text, /total price of \$1,200\.00/);
  assert.match(text, /4 monthly payments of \$300\.00 each/);
  assert.match(text, /payment 4: \$300\.00 due Mar 1, 2027/);
  assert.match(text, /No interest, finance charge or late fee/);
  assert.doesNotMatch(agreementSections(pkg).map((s) => s.paragraphs.join(" ")).join(" "), /Payment Plan/);
  console.log("payment plan ok");
}
