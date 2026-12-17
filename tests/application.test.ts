import assert from "node:assert/strict";
import { validateApplication, sourceLabel, cleanPartial, STEPS } from "../lib/application";
import { applicantEmail, coachEmail, sendEmail, youTubeId } from "../lib/email";
import { site } from "../content/site";
import { saveApplication } from "../lib/store";

const good = {
  ageRange: "35-44", fitnessLevel: "intermediate", obstacles: ["time", "nutrition", "time", "bogus"], otherObstacle: "should be dropped",
  goal: "lose_fat", goalDetails: "Lose 15 lbs <script>alert(1)</script>", whyNow: "New year, new me",
  fullName: "Tyler Kendrick", email: "TKendrick1802@Gmail.com ", phone: "(443) 800-4593",
  invest: "yes", instagram: "@@tyler.k", source: "Instagram",
};

const r = validateApplication(good);
assert.ok(r.ok);
if (r.ok) {
  assert.deepEqual(r.data.obstacles, ["time", "nutrition"]);
  assert.equal(r.data.otherObstacle, "", "otherObstacle ignored unless Other is picked");
  assert.equal(r.data.email, "tkendrick1802@gmail.com");
  assert.equal(r.data.instagram, "@tyler.k");
  const e = coachEmail(r.data);
  assert.ok(!e.html.includes("<script>"), "HTML must be escaped");
  assert.ok(e.html.includes("&lt;script&gt;"));
  assert.ok(e.html.includes("Source: Instagram"));
  assert.ok(e.html.includes("Not enough time, Not knowing what to eat"));
  assert.ok(e.html.includes("Lose fat: Lose 15 lbs"));
  assert.ok(!e.subject.includes("PARTIAL"));
  assert.ok(e.html.includes('href="tel:4438004593"'));
  assert.ok(e.html.includes("Willing to Invest Now") && e.html.includes("Yes, I&#39;m ready to invest in myself") || e.html.includes("Yes, I'm ready to invest in myself"));
  assert.ok(e.html.includes('href="https://instagram.com/tyler.k"'));
  const fs = await import("node:fs");
  fs.writeFileSync("/tmp/email-preview.html", e.html);
}

const bad = validateApplication({ obstacles: [], email: "nope", phone: "123", instagram: "x".repeat(100) });
assert.ok(!bad.ok);
if (!bad.ok) {
  for (const k of ["ageRange", "fitnessLevel", "obstacles", "goal", "whyNow", "invest", "fullName", "email", "phone", "instagram"])
    assert.ok(k in bad.errors, `expected error for ${k}`);
}
assert.ok(!validateApplication(null).ok);
const needOther = validateApplication({ ...good, obstacles: ["other"], otherObstacle: "" });
assert.ok(!needOther.ok && "otherObstacle" in needOther.errors, "Other requires text");
const withOther = validateApplication({ ...good, obstacles: ["time", "other"], otherObstacle: "Sleep & stress" });
assert.ok(withOther.ok);
if (withOther.ok) assert.ok(coachEmail(withOther.data).html.includes("Other (Sleep &amp; stress)"));
assert.ok(validateApplication({ ...good, instagram: "" }).ok);
// Instagram or Facebook: a name or a profile link is kept as typed; only a plain handle gets the @.
{
  const fbName = validateApplication({ ...good, instagram: "  John   Smith " });
  assert.ok(fbName.ok && fbName.data.instagram === "John Smith");
  if (fbName.ok) {
    const h = coachEmail(fbName.data).html;
    assert.ok(h.includes("John Smith") && !h.includes("instagram.com/John"), "a name is not turned into an Instagram link");
  }
  const fbLink = validateApplication({ ...good, instagram: "facebook.com/john.smith.5" });
  assert.ok(fbLink.ok);
  if (fbLink.ok) assert.ok(coachEmail(fbLink.data).html.includes('href="https://facebook.com/john.smith.5"'));
  const evil = validateApplication({ ...good, instagram: "javascript:alert(1)//facebook.com/x" });
  assert.ok(evil.ok);
  if (evil.ok) assert.ok(!coachEmail(evil.data).html.includes('href="javascript'), "only real profile links become links");
}
assert.ok(!validateApplication({ ...good, invest: "" }).ok, "the invest question is required");
assert.ok(!validateApplication({ ...good, invest: "maybe" }).ok);
assert.ok(validateApplication({ ...good, invest: "no" }).ok);
assert.ok(validateApplication({ ...good, goalDetails: "" }).ok, "goal details are optional");
assert.ok(!validateApplication({ ...good, goal: "maintain" }).ok);
assert.ok(!validateApplication({ ...good, ageRange: "23-29" }).ok, "old age ranges are gone");
assert.deepEqual(STEPS[0], ["fullName", "email"], "name + email first");
assert.deepEqual(STEPS[STEPS.length - 1], ["phone", "instagram"], "phone + Instagram last");
assert.deepEqual(STEPS[STEPS.length - 2], ["invest"], "the invest question comes right before the contact details");

// Partial leads
assert.equal(cleanPartial({ fullName: "T", email: "x@y.co" }), null);
assert.equal(cleanPartial({ fullName: "Tyler K", email: "nope" }), null);
const p1 = cleanPartial({ fullName: " Tyler K ", email: "T@Y.co", ageRange: "35-44", goal: "bogus", obstacles: ["time", "x"], invest: "bogus", instagram: "x".repeat(100) });
assert.ok(p1);
assert.deepEqual(p1, { fullName: "Tyler K", email: "t@y.co", ageRange: "35-44", obstacles: ["time"], source: "Main Website" });
{
  const pe = coachEmail(p1!, { stepReached: 2, totalSteps: STEPS.length });
  assert.ok(pe.subject.includes("PARTIAL") && pe.subject.includes("Tyler K"));
  assert.ok(pe.html.includes("Stopped at question 3 of 8"));
  assert.ok(pe.html.includes("Not enough time"));
  assert.ok(pe.text.includes("Phone: —"));
  const fs = await import("node:fs"); fs.writeFileSync("/tmp/partial-email.html", pe.html);
}
assert.equal(validateApplication({ ...good, source: "" }).ok && (validateApplication({ ...good, source: "" }) as any).data.source, "Main Website");

assert.equal(sourceLabel(null), "Main Website");
assert.equal(sourceLabel("instagram"), "Instagram");
assert.equal(sourceLabel("tiktok_bio"), "Tiktok Bio");
assert.equal(sourceLabel("<b>x</b>"), "Bxb");

// sendEmail / saveApplication with mocked fetch
const calls: { url: string; init: any }[] = [];
globalThis.fetch = (async (url: string, init: any) => { calls.push({ url, init }); return new Response("{}", { status: 200 }); }) as any;
process.env.RESEND_API_KEY = "re_test";
await sendEmail({ to: "coach@example.com", subject: "s", html: "h", text: "t", replyTo: "a@b.co" });
const body = JSON.parse(calls[0].init.body);
assert.equal(calls[0].url, "https://api.resend.com/emails");
assert.equal(body.reply_to, "a@b.co");
assert.deepEqual(body.to, ["coach@example.com"]);

await saveApplication((r as any).data); // storage disabled → no call
assert.equal(calls.length, 1);
process.env.SUPABASE_URL = "https://x.supabase.co/";
process.env.SUPABASE_SERVICE_ROLE_KEY = "srk";
await saveApplication((r as any).data);
assert.equal(calls[1].url, "https://x.supabase.co/rest/v1/applications");
assert.deepEqual(JSON.parse(calls[1].init.body).help_areas, ["time", "nutrition"]);
assert.equal(JSON.parse(calls[1].init.body).goal, "Lose fat: Lose 15 lbs <script>alert(1)</script>");

globalThis.fetch = (async () => new Response("bad", { status: 403 })) as any;
await assert.rejects(sendEmail({ to: "x@y.co", subject: "s", html: "h", text: "t" }), /Resend error 403/);

// Applicant email + YouTube links
for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?si=abc", "https://youtube.com/shorts/dQw4w9WgXcQ", "https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ"])
  assert.equal(youTubeId(u), "dQw4w9WgXcQ", u);
if (r.ok) {
  const e = applicantEmail(r.data, { siteUrl: "https://example.vercel.app/" });
  assert.ok(e.html.includes("Hi Tyler,"));
  assert.ok(e.html.includes('href="https://example.vercel.app/next-steps"'));
  assert.ok(e.text.includes("https://example.vercel.app/next-steps"));
  assert.ok(!e.html.includes("youtube") && !e.html.includes("coach-photo"), "no photo/video in email");
  const fs = await import("node:fs"); fs.writeFileSync("/tmp/applicant-email.html", e.html);
}

console.log("All tests passed");
