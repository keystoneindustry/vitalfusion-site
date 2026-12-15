import assert from "node:assert/strict";
import { AUDIT, AUDIT_STEPS, QUESTIONS, auditEmail, coachAuditEmail, proteinTarget, scoreAudit, sequencePayload, validateAudit, applicationPrefill } from "../lib/audit";

const best = Object.fromEntries(QUESTIONS.map((q) => [q.id, [...q.options].sort((a, b) => b.pts - a.pts)[0].value]));
const worst = Object.fromEntries(QUESTIONS.map((q) => [q.id, [...q.options].sort((a, b) => a.pts - b.pts)[0].value]));
const base = { name: "  Mike   Jones ", email: "Mike@Example.com", goal: "skinny_fat", bodyFatPct: 22, weightLb: "180" };

// 13 questions, then the contact screen
assert.equal(AUDIT_STEPS.length, 14);
assert.equal(AUDIT.event, "physique_audit.completed");

// A perfect audit: 100, no bottleneck
const top = validateAudit({ ...base, answers: best });
assert.ok(top.ok);
if (top.ok) {
  const r = scoreAudit(top.data);
  assert.equal(r.score, 100);
  assert.equal(r.bottleneck, "dialed");
  assert.equal(top.data.firstName, "Mike");
  assert.equal(top.data.email, "mike@example.com");
  assert.equal(top.data.source, "Physique Audit");
}

// The worst audit: low score, not lifting wins
const low = validateAudit({ ...base, answers: worst });
assert.ok(low.ok);
if (low.ok) {
  const r = scoreAudit(low.data);
  assert.ok(r.score < 15, `score ${r.score}`);
  assert.equal(r.bottleneck, "lifting");
  assert.equal(r.fixes.length, 3);
}

// One weak spot at a time picks that bottleneck
const cases: [string, Record<string, string>][] = [
  ["overload", { progress: "untracked" }],
  ["protein", { protein: "no_idea" }],
  ["weekends", { weekends: "off" }],
  ["consistency", { restarts: "3+" }],
  ["recovery", { sleep: "under6" }],
  ["movement", { steps: "under4k" }],
  ["lifting", { liftDays: "1-2" }],
];
for (const [want, change] of cases) {
  const v = validateAudit({ ...base, answers: { ...best, ...change } });
  assert.ok(v.ok);
  if (v.ok) {
    const r = scoreAudit(v.data);
    assert.equal(r.bottleneck, want);
    assert.ok(r.score < 100 && r.score > 60);
    const p = sequencePayload(v.data, r);
    for (const k of ["first_name", "score", "bottleneck", "why", "fix_1", "fix_2", "fix_3", "first_step", "mistake_1", "mistake_2", "mistake_3", "coaching", "protein"]) assert.ok(p[k], `${want}: ${k}`);
    const e = auditEmail(v.data, r, "https://vitalfusioncoaching.com/");
    assert.ok(e.html.includes("https://vitalfusioncoaching.com/apply?source=physique-audit-email"));
    assert.ok(e.text.includes("Hi Mike,"));
    assert.ok(coachAuditEmail(v.data, r).subject.includes("Mike Jones"));
    assert.ok(applicationPrefill(v.data, r).goal === "recomp");
  }
}

// Protein target stays between 130 and 200 and is rounded to 5
assert.equal(proteinTarget(120, 12), 130);
assert.equal(proteinTarget(300, 30), 200);
assert.equal(proteinTarget(180, 22) % 5, 0);

// Validation
const bad = validateAudit({ name: "", email: "nope", answers: {} });
assert.ok(!bad.ok && bad.errors.name && bad.errors.email && bad.errors.goal && bad.errors.bodyType && bad.errors.weight && bad.errors.liftDays);
const oneScreen = validateAudit({ goal: "lose_fat" }, ["goal"]);
assert.ok(oneScreen.ok);
const xss = validateAudit({ ...base, name: "<b>x</b>", answers: best });
assert.ok(xss.ok && !auditEmail(xss.data, scoreAudit(xss.data), "https://x.co").html.includes("<b>x</b>"));
console.log("Audit tests passed");
