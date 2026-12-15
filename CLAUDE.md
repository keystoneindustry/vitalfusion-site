# Project notes for Claude Code

Vital Fusion Coaching (vitalfusioncoaching.com): online fitness coaching. The owner
is not a developer; explain changes plainly and keep the site simple.

- Stack: Next.js (App Router, TypeScript), plain CSS in `app/globals.css` (no Tailwind),
  hosted on Vercel. Email via Resend REST API (`lib/email.ts`), optional Supabase via
  REST (`lib/store.ts`). Avoid adding dependencies unless they clearly earn their place.
- The homepage (Dec 7, 2026) is a simple 1:1 physique coaching page (no longer aimed at busy professionals). Hero: bubble
  "1:1 physique coaching", headline "Build muscle. / Get lean.", then the application embedded right there (`ApplyForm`
  with `embedded`). Then "I've been at both ends." with 3 photos of Tyler (skinny → 205 lb fluffy → now 190 lb, in
  `public/images/transformation/`) as a swipe carousel on phones / 3 across on desktop, 3 short paragraphs, a client
  results carousel (Charlie + 2 quote cards with weigh-in graphs, from `results` in content/site.ts) and one button back
  up to the application (#apply). Copy: `hero` + `story` in content/site.ts. Old sections' copy (pain, pillars, how, fit,
  about, video, appScreens) is still in site.ts but not shown. The old video landing page is saved on the git branch
  `backup-video-homepage` (to switch back: push that branch to main).
- All homepage copy lives in `content/site.ts`; layout in `app/page.tsx`; promo landing page in
  `app/vital-method/`. Images are in `public/images/`. Only add real client results and testimonials.
- CSS is phone-first: base rules are for phones, `@media (min-width: 860px)` for desktop.
  Keep the page lean (short copy, proof early, one repeated CTA).
- `/welcome` is a hidden (noindex, not in nav) page a new client lands on right after paying: Tyler pastes
  `https://vitalfusioncoaching.com/welcome` into the checkout's after-payment redirect. Only a tick, "Payment confirmed",
  "You're in. Welcome to the team." and one short paragraph, nothing else (Tyler is on the call with them when they pay). Copy in `content/site.ts` → `welcome`; page `app/welcome/page.tsx`.
- `/next-steps` is a hidden (noindex, not in nav) page linked only from the applicant
  confirmation email (`applicantEmail` in `lib/email.ts`). Copy in `content/site.ts` → `nextSteps`.
- `/macros` is a hidden (noindex) lead magnet called the **Nutrition Plan Calculator** (never "macro calculator" in anything people see; the URL stays /macros, event name stays macro_quiz.completed) for Instagram ("comment MACROS"
  via ManyChat → `/macros?source=macros`). Math + rules in `lib/macros.ts` (Mifflin-St Jeor;
  protein 0.9 g/lb (1.0 for build muscle) max 180; fat 0.35 g/lb (0.42 for build muscle) max 80, up to 100 if carbs ≥100, NEVER below 40 g; carbs ≥100 g;
  fiber 14 g/1000 kcal; calorie floors; fat loss: under 16 = maintenance, 16–17 = normal deficit at their chosen pace plus an under-18 note). Goal is the first
  question and branches the funnel: Lose fat → pace question + deficit; Build muscle → +200 kcal;
  Recomp (replaced Maintain; gold "New" option) → 200 kcal under maintenance, protein 1 g/lb max 200, fat 0.3 g/lb kept between 40 and 90, rest carbs;
  no goal-weight question: after weight they pick the body-type photo closest to them (AI-generated, faces cropped out, `public/images/bodytypes/m12.webp` … `f40.webp`; `BODY_TYPES` in `lib/macros.ts`: men 12–30 %, women 18–40 %)
  and `bodyComp()` works out lean mass and a first target weight (shown on the results page and in the results email). After obstacles come two optional food screens
  ("Which foods do you love?" chips + text, "Anything you don't eat?" chips + text; options in `lib/foods.ts`).
  Results show an AI "Your sample day" (breakfast, lunch, dinner, snack) built like the coaching app's perfect
  day: Claude writes meals around their likes (`lib/sample-day.ts`, `lib/ai.ts`, needs ANTHROPIC_API_KEY), USDA
  numbers (`lib/usda.ts`, needs USDA_API_KEY), then portion fitting (`lib/portion-fit.ts`: each meal fitted to
  its share 25/30/30/15 %, then a small whole-day pass) so the day hits their calories/macros. A word check
  (`avoidClashes`) rejects meals with foods they avoid (one retry, then fallback). `/api/macros/meals` builds it
  and sends the results email (with the sample day, or the 3 favourite meals minus avoided foods as fallback);
  the browser calls it with keepalive while `/api/macros` (mealsPending) does sheet/coach/sequence. Limits:
  4 builds per IP per hour, MEAL_AI_DAILY_CAP (default 300) per server per day. Sheet has "Favorite Foods" and
  "Foods Avoided" columns. Under the sample day: "Download my meal plan (PDF)" (`lib/nutrition-pdf.ts`, browser-only):
  pages drawn on canvas in Inter, styled like Tyler's coaching guides (dark cover + gold title line, white pages
  with logo header, blue labels, dark callouts with gold labels), embedded as JPEGs in a hand-built PDF with a
  clickable Apply link. Worded as a free sample plan, not a client document. Obstacles (`obstaclesFor`) and meal
  explanations (`content/site.ts` → `macroQuiz.meals[].why[goal]`) differ by goal. Emails in `lib/macro-email.ts`,
  API `app/api/macros/route.ts`, copy/meals in `content/site.ts` → `macroQuiz`. Leads go to the
  coach's email and a Google Sheet via an Apps Script webhook (`lib/sheets.ts`,
  `docs/google-sheet-setup.md`). Follow-up emails: Resend Automation "Macro quiz follow-up (day 2, 4, 7)" (ENABLED
  Nov 9, 2026), triggered by the `macro_quiz.completed` event (`lib/resend-events.ts`);
  `/api/apply` sends `coaching.applied`, which stops it. Day 2 = their obstacles + steps, payoff
  (goal date), reality, their favourite foods (`foods_line` → template var FOODS_LINE), soft CTA; day 4 = biggest mistake for their goal; day 7 = check-in.
  Every live-site signup is also added to the Resend segment "Nutrition Plan Calculator" (`addToCalculatorSegment` in `lib/resend-events.ts`, production only) for manual Broadcasts. Personalized pieces are built in `lib/sequence.ts` and sent in the event payload; templates
  macro-seq-1/2/3 live in Resend (copies in `docs/email-templates/`). Subjects: "👀 I found the problem in
  your quiz answers" / "❌ Stop doing this (it's why you're stuck)" / "🤔 Be honest with me…". Duplicate guard: the automation
  sets contact property `macro_sequence = started` and skips anyone who already has it. Footer address:
  1802 Charolais Court, Bel Air, MD 21015.
- Free 60-day meal plans (reel #024, Instagram "comment PLAN" via ManyChat): hidden (noindex) pages `/plan/workday`
  ("The 9-to-5 Plan") and `/plan/everyday` ("The Everyday Plan"), links `/plan/<slug>?source=instagram`. Config + validation in
  `lib/meal-plans.ts`; page `app/plan/[slug]/` (name + email → thank-you screen with the PDF download right away). PDFs are
  static files in `public/plans/` (built outside the repo from the amounts in the Claude project note
  `claude/meal-plan-guides-024.md`). `/api/meal-plan` emails the PDF link at once (`lib/meal-plan-email.ts`), sends
  `meal_plan_workday.requested` / `meal_plan_everyday.requested` (Resend Automations "Meal plan follow-up – 9-to-5 / Everyday
  (day 2, 5, 8)", stopped by `coaching.applied`, duplicate guard contact property `meal_plan_<slug>_sequence = started`,
  sets `meal_plan`), adds them to the one Resend segment "60-Day Meal Plan (both plans)" (`addToSegment`, production only;
  the Resend plan allows only 3 segments), saves a `meal_plan` funnel lead (details.plan) and emails the coach. Templates
  "Meal plan <Plan> 1/2/3" live in Resend (copies + generator in `docs/email-templates/meal-plan/`). Their coaching buttons
  go to `/?source=meal-plan-<slug>-email`; the PDF's to `/?source=meal-plan-<slug>-pdf`. Charlie's graph for emails:
  `public/images/email/charlie-graph.jpg`.
- Free Fat Loss Grocery List (Instagram "comment LIST" via ManyChat): hidden (noindex) page `/grocery-list`
  (`/grocery-list?source=instagram`), form `app/grocery-list/GroceryListForm.tsx` (same look as the meal plan pages), config,
  validation and emails in `lib/grocery-list.ts`, PDF `public/plans/fat-loss-grocery-list.pdf` (built outside the repo; its
  coaching button goes to `/?source=grocery-list`). `/api/grocery-list` emails the PDF link, sends `grocery_list.signed_up`
  (Resend Automation "Grocery list follow-up (day 2, 4, 7)", stopped by `coaching.applied`, duplicate guard contact
  property `grocery_list_sequence = started`; templates "Grocery list 1/2/3", copies + generator in
  `docs/email-templates/grocery-list/`, buttons go to `/?source=grocery-list-email`), saves a `grocery_list` funnel lead
  and emails the coach. No Resend segment (all 3 used). Subjects are set on each automation step (they override the
  template's subject), so change both.
- The Shredded in 90 Blueprint (free guide; was "The Busy Professional Blueprint" until Dec 11, 2026, when all busy-professional wording was removed from the PDF, page and emails, keeping Tyler's full-time-job story on page 3 "How I got shredded working full-time"; URL /blueprint and file names unchanged; buttons say "the Blueprint"): hidden page `/blueprint`
  (`/blueprint?source=instagram`), form `app/blueprint/BlueprintForm.tsx`, config, validation and emails in
  `lib/blueprint.ts`, PDF `public/plans/the-blueprint.pdf` (source `docs/pdf-source/blueprint/build.py`, run with Python +
  Playwright; the pulldown picture is `straight-arm-pulldown.jpg` next to it; 13 pages: page 3 "Who made this" with Tyler's work-clothes photo and 215 → 190 lbs before/after, page 8 is a sample week, page 10 is micronutrients from his Cronometer log, the last page has his gym photo; photos are tyler-*.jpg next to build.py; its coaching button goes to
  `/apply?source=blueprint` (straight to the application)). 3-day split, cardio, its own 1,900-calorie meal plan + grocery list (Nov 28, 2026, Tyler's
  Cronometer day: 1,926 cal, 175 g protein, 187 g carbs, 41 g fat, 35 g fiber; breakfast Greek yogurt bowl, salmon lunch,
  pre-workout shake + 6 rice cakes, post-workout chicken + potatoes; only the day total is shown, not per-meal macros; rest days (Dec 1): swap the pre-workout meal for 3½ oz chicken + 50 g avocado + salsa, or a protein bar + fruit, about 250 cal),
  recovery, supplements (fish oil 2 g). Tyler wants this PDF plain (no cards, tiles or pills) and no "results vary" line next to the
  meal plan. `/api/blueprint` emails the PDF link, sends `blueprint.signed_up` (Resend Automation "Blueprint follow-up
  (day 2, 4, 7, 10, 14)", stopped by `coaching.applied`, duplicate guard contact property `blueprint_sequence = started`;
  templates "Blueprint 1–5", copies + generator in `docs/email-templates/blueprint/`, buttons go to
  `/apply?source=blueprint-email` for "Apply" buttons (emails 3 to 5) and `/?source=blueprint-email` for "See how 1:1 coaching works" (emails 1 and 2)), saves a `blueprint` funnel lead (Supabase `record_funnel_lead` + `funnel_leads_kind_check`
  must allow 'blueprint') and emails the coach ("New blueprint lead: Name"). No Resend segment.
- The Physique Audit (built Dec 15, 2026): hidden (noindex) page `/audit` (`/audit?source=instagram`), a 22-question quiz for guys who lift
  but look skinny fat (men only). Goal → how long they've been trying → body-type photo → weight → lifting experience → 16 scored taps → what derails them (3 unscored `CONTEXT` questions) → first name + email → short "scoring" screen → results:
  score out of 100 (ring), #1 bottleneck (lifting / overload / protein / weekends / consistency / recovery / movement, or "dialed" when
  nothing is weak), 5 areas out of 10 (training, nutrition, consistency, recovery, daily movement), 3 exact steps for the week, protein target, "Also holding you back" (up to 4 other weak answers: what's wrong, not how to fix it; `gap` text on the options), "what a quiz can't build for you" (`BEYOND_AUDIT`; Tyler wants clear next steps plus an honest view of what's left, so coaching is the obvious next move),
  (1 g per lb of their first target weight, 130–200 g), Charlie's graph and an Apply button (`/apply?source=physique-audit`, application
  pre-filled). Questions, scoring, all results wording, the results email, the coach email and the personal pieces of the follow-ups are
  in `lib/audit.ts`; UI in `app/audit/PhysiqueAudit.tsx` (`.pa-*` styles); `/api/audit` emails the results, sends
  `physique_audit.completed` with `sequencePayload()` (bottleneck, why, fixes, first step, mistake, coaching line), saves a
  `physique_audit` funnel lead (Supabase `record_funnel_lead` + `funnel_leads_kind_check` must allow it) and emails the coach.
  Follow-ups (day 2, 4, 7, 10, 14): templates "Physique Audit 1–5", copies + generator in `docs/email-templates/audit/` (variables with
  fallbacks in variables.json; buttons `/?source=physique-audit-email` for emails 1–3, `/apply?source=physique-audit-email` for 4–5).
  Tyler's photos for email 3: `public/images/email/tyler-skinny.jpg`, `tyler-205.jpg`, `tyler-now.jpg`.
- Conversion tracking: every live calculator signup, meal plan request, grocery list request and application is also saved to the coaching app's Supabase
  (project bcwytsuqudwghxctxoef) table `funnel_leads` via the insert-only RPC `record_funnel_lead` (`lib/funnel.ts`,
  publishable key + FUNNEL_TOKEN env, production only). The business dashboard joins it with `clients` by email. The coach portal's CRM tab (coaching app, `/coach/crm`) reads the same table; applications also send `details` {phone, instagram, goal} so the CRM can show them.
  Tracking links: `/macros?source=<platform>` and `/?source=<platform>` (instagram, youtube, facebook, tiktok).
- Old Emergent URLs (/application, /vital-method-application) redirect in `next.config.mjs`.
- The application (`app/apply/ApplyForm.tsx`) is multi-step, one question per screen; step order
  is `STEPS` in `lib/application.ts` (Nov 28, 2026): name + email ("First things first, who am I talking to?") → age range
  (Under 25 / 25-34 / 35-44 / 45-54 / 55+) → fitness level → main goal (tap: lose fat / build muscle / recomp / get back in
  shape, plus optional details) → "What's gotten in the way before?" (multi; "Other" reveals a required text box,
  `otherObstacle`) → "What would hitting this goal change for you?" → phone + Instagram (optional).
  Partial leads: after screen 1 and every screen after, the form posts to `/api/apply/partial`, which saves the answers
  so far in the coaching app's Supabase (table `application_drafts`, token-checked functions save/get/mark_application_draft,
  `lib/drafts.ts`, FUNNEL_TOKEN), and the first time saves an `application_partial` funnel lead (production only) and sends
  `application.started` {first_name, resume_url} to Resend (Automation "Finish your application (3 hours, then 2 days)",
  templates "Finish application 1/2", copies + generator in `docs/email-templates/application/`, stopped by
  `coaching.applied`, duplicate guard contact property `application_sequence = started`). Every save re-schedules a
  "⏳ PARTIAL Coaching Application" alert to the coach (same layout as the lead email, `coachEmail(a, { stepReached })`)
  for 30 minutes after their latest answer (Resend scheduled email; id stored on the draft); `/api/apply` cancels it and
  marks the draft completed when they finish. `/apply?resume=<draft id>` (the emails' button) reloads their answers and
  opens the first unanswered question. Old Supabase `applications` columns are reused (help_areas = obstacles).
- Application questions live only in `lib/application.ts`; the form, validation and
  email all read from it.
- Run `npm test` after touching `lib/`. Run `npm run build` before pushing.
- Planned next: Instagram handle, then later a programs/shop page, Stripe Checkout for meal
  plans and training programs (one-time) and monthly coaching (subscription), with
  Supabase auth + storage so purchased PDFs are only downloadable by buyers.
- Design: dark theme, accent #6a9fc6 with gold #ffe7ab, large mobile-friendly tap targets. Most visitors
  are on phones.
- Example foods in tips (results page + day 2 email) use tokens like `{protein:4}` filled by `fillFoods()`
  in `lib/foods.ts`, so nobody is shown a food they said they don't eat.
- Legal (Nov 23, 2026, approved by Tyler; updated Dec 8, 2026: coaching now runs on Trainerize, education hub + community + payments on Commas, no more own app/Stripe; PDFs in Google Drive Legal folder): hidden (noindex, not in the menu) pages `/terms` and `/privacy`, text in
  `content/legal.ts`, rendered by `app/components/LegalPage.tsx`. Footer (`SiteChrome.tsx`) links both + a one-line
  "not medical advice" disclaimer; the application's last step says "By applying, you agree to our Terms of Service and
  Privacy Policy." The coaching app's sign-in screen links them too. Keep them in sync with the app's coaching agreement
  (coaching-app/lib/agreement.ts): no refunds once paid, monthly cancel by email, Maryland law. No "last updated" line is shown (Tyler's call); LEGAL_UPDATED is kept for reference only.
- Ad tracking (Nov 27): `lib/attribution.ts` + `app/components/Attribution.tsx` (in the root layout). An ad link tagged with
  `source=facebook-ad&utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&ad_id={{ad.id}}&adset_id={{adset.id}}&campaign_id={{campaign.id}}`
  (Meta fills in the braces) is remembered on the device for 90 days (localStorage `vf-ad`, last ad click wins). Every form
  sends it as `attr`; the API routes save it with `withAttribution()` (lib/funnel.ts) into `funnel_leads.details`
  (campaign, adset, ad, ad_id, …) and file the lead under the ad link's source ("Facebook Ad"). The coach portal's Ads report reads it.
  No Meta Pixel yet.
