# Project notes for Claude Code

Vital Fusion Coaching (vitalfusioncoaching.com): online fitness coaching. The owner
is not a developer; explain changes plainly and keep the site simple.

- Stack: Next.js (App Router, TypeScript), plain CSS in `app/globals.css` (no Tailwind),
  hosted on Vercel. Email via Resend REST API (`lib/email.ts`), optional Supabase via
  REST (`lib/store.ts`). Avoid adding dependencies unless they clearly earn their place.
- The homepage (Dec 7, 2026; look refreshed Dec 16, 2026) is a simple 1:1 physique coaching page (no longer aimed at busy professionals),
  built as one continuous page: no section lines or boxes except the application card. Top: small label "1:1 physique coaching",
  headline "Build muscle. / Get lean." (homepage headings and the "Apply now" button use the application's tall condensed capitals, Bebas Neue, since Dec 17), the line "Custom training · Custom nutrition · Weekly check-ins" (`hero.chips`) with "24/7 messaging with me" right under it (`hero.chipsLine2`) and one big
  "Apply now" button (`hero.startButton`, `app/components/ApplyGate.tsx`): tapping it opens the application (`ApplyForm` with
  `embedded`) in the same spot. It opens by itself for `?resume=`, saved progress, `#apply`, and when any `a[href="#apply"]` is tapped.
  Then "I've been at both ends." with 3 photos of Tyler (skinny → 205 lb fluffy → now 190 lb, in `public/images/transformation/`) as a
  swipe carousel on phones / 3 across on desktop, 3 short paragraphs signed "Tyler Kendrick · Your coach", a client results carousel
  (Charlie + 2 quote cards with weigh-in graphs, from `results` in content/site.ts) and the closing "Your turn." with a button back up
  to the application. Copy: `hero` + `story` in content/site.ts. Refresh styles are the "Dec 2026 refresh" block at the end of
  globals.css, scoped to `.home` and `.apply-solo` (the /apply page): headings in Manrope (`--font-display`), accent words in blue
  (no serif italics there), glass application card, segmented progress (`.progress-segs`, one per question), squared buttons in normal case, sections
  fade in (`Reveal`). Other pages (Blueprint, calculator, plans) still use the older look. Old sections' copy (pain, pillars, how, fit,
  about, video, appScreens) is still in site.ts but not shown. The old video landing page is saved on the git branch
  `backup-video-homepage` (to switch back: push that branch to main).
- All homepage copy lives in `content/site.ts`; layout in `app/page.tsx`; promo landing page in
  `app/vital-method/`. Images are in `public/images/`. Only add real client results and testimonials.
- CSS is phone-first: base rules are for phones, `@media (min-width: 860px)` for desktop.
  Keep the page lean (short copy, proof early, one repeated CTA).
- `/coachingprogram` (Dec 17, 2026) is a hidden (noindex, not in nav) page: the old video landing page (video, pain, 3 pillars,
  how it works, client results, what you get, coach, fit, closing; still worded for busy professionals), brought back for email
  buttons that say "See how 1:1 coaching works" (`/coachingprogram?source=<name>`; its buttons pass the source on to /apply).
  Page `app/coachingprogram/page.tsx`; top text in `content/site.ts` → `coachingProgram`, the rest uses the old copy blocks
  (pain, pillars, how, results, whatYouGet, about, fit, closing). No app demo (Tyler no longer uses that app).
  New Year's offer (Tyler, Dec 24, 2026): strip at the top, gold box under the video button and a line above the last button, text in
  `coachingProgram.newYear`. It's a real limit: lower `left` (starts at 5) each time someone joins; 0 hides all three. Call it "New Year's
  rate" or a reward for taking action, never a discount, deal or % off, and never show an amount. Share link: `/coachingprogram?source=new-year`.
- TWO SEPARATE FUNNELS (Tyler, Dec 17, 2026). (Since Dec 22, 2026 the Blueprint EMAILS go to /challenge instead of the video funnel; the PDF button still uses it.) The booking funnel is EXCLUSIVE to the Blueprint: the Blueprint PDF's apply
  button and the Blueprint follow-up emails. Nothing else leads to the booking page.
  (1) Regular application: the homepage form, plain `/apply` (Nutrition Plan Calculator button, "finish your application"
  emails `/apply?resume=`, any other link). Ends with the plain "Application received" message. Normal header.
  (2) Video funnel: Blueprint emails → `/coachingprogram` (video page) → `/coachingprogram/apply` (its own application address,
  `ApplyForm funnel`) → `/book` → `/call-booked`; and the Blueprint PDF button `/apply?source=blueprint` (any /apply link whose
  source starts with "blueprint" is treated as the funnel, `app/apply/page.tsx`) → `/book` → `/call-booked`. In the funnel the
  header shows only the logo and name with nothing to tap (`FUNNEL_PATHS` in `app/components/SiteChrome.tsx`, plus the
  `funnel-mode` class the form sets on /apply), and no funnel page links to the homepage. Both send Tyler the same application
  email. Same questions and same look in both (one list in `lib/application.ts`).
- The video funnel's booking part went live Dec 17, 2026 (`videoFunnelLive: true` in content/site.ts; `lib/video-funnel.ts`).
  Setting it to false takes /book, /call-booked, the redirect after /apply and the bare header off the live site again.
- "Book your call" reminders (Dec 17, 2026; video funnel only): when a video-funnel
  application is sent with the funnel on and the invest answer isn't "No", `/api/apply` sends `strategy_call.invited`
  {first_name} to Resend (Automation "Book your call (1 hour, then 1 day)", id 01a286cc-4cfe-7022-a26c-b9e97ae92862, enabled: waits
  1 hour → template "Book call 1" (`book-call-1`), waits 1 day → "Book call 2" (`book-call-2`); duplicate guard contact property
  `strategy_call_sequence = started`; copies + generator in `docs/email-templates/book-call/`; buttons go straight to the Cal.com
  link). `strategy_call.booked` stops it, sent two ways: `/api/call-booked` (the /book page, the moment they book there) and
  `/api/cal/booked?key=<CAL_WEBHOOK_TOKEN env, set in Vercel>` (a Cal.com webhook Tyler adds in Cal.com → Settings → Developer →
  Webhooks, trigger "Booking created", so bookings made any other way count too). For those applicants the instant "we got your
  application" email also says to book, with a button to the Cal.com link (`confirmationEmail.funnel*`, `applicantEmail(app, { bookUrl })`).
- Booking funnel (Dec 17, 2026): after a video-funnel application (`ApplyForm funnel`: /coachingprogram/apply, or /apply with a blueprint source) is sent, anyone who didn't answer "No" to the invest question goes to the
  hidden (noindex) page `/book` ("Congrats, you qualify." + what the call covers + Tyler's Cal.com calendar embedded on the page,
  `app/book/BookCall.tsx`; their name and email are passed along in sessionStorage `vf-book` and filled in on the calendar). When
  they book, Cal's embed event sends them to the hidden page `/call-booked` ("You're almost there": 4 steps, then client results. 1 Tyler's 77-second vertical video (`public/video/before-call.mp4`, 720×1280, with poster `before-call.jpg`; path in `callBooked.video.src`) + a "Confirm your call" button that opens their
  Messages app with "Hi, I'm locking in my call." ready to send to Tyler's number (`callBooked.confirmText`, an sms: link), 2 add the call to your calendar (Tyler's screenshot
  `public/images/funnel/calendar-yes.jpg`), 3 common questions (tap to open, `callBooked.faq`), 4 get ready). "No" answers see the plain "Application received"
  message. Copy + the Cal link: `content/site.ts` → `bookCall`, `callBooked`. Styles: "Booking funnel" blocks at the end of globals.css; look modelled on a funnel Tyler liked
  (tall condensed capitals in Bebas Neue `--font-cond`, slanted blue headline line, solid "Step n of 4" pills, lines between steps,
  outlined "Choose a time" button) in his own colours. No "limited slots" or "mandatory" wording.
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
  templates "Blueprint 1–5", copies + generator in `docs/email-templates/blueprint/`, since Dec 22, 2026 all 5 end by inviting them to the
  90-Day Challenge: button "See the 90-Day Challenge" → `/challenge?source=blueprint-email` (before that: "See how 1:1 coaching works" →
  `/coachingprogram?source=blueprint-email`, the video page; to go back, restore build.py from before Dec 22 and republish the 5 templates)), saves a `blueprint` funnel lead (Supabase `record_funnel_lead` + `funnel_leads_kind_check`
  must allow 'blueprint') and emails the coach ("New blueprint lead: Name"). No Resend segment.
- Conversion tracking: every live calculator signup, meal plan request, grocery list request and application is also saved to the coaching app's Supabase
  (project bcwytsuqudwghxctxoef) table `funnel_leads` via the insert-only RPC `record_funnel_lead` (`lib/funnel.ts`,
  publishable key + FUNNEL_TOKEN env, production only). The business dashboard joins it with `clients` by email. The coach portal's CRM tab (coaching app, `/coach/crm`) reads the same table; applications also send `details` {phone, instagram, goal} so the CRM can show them.
  Tracking links: `/macros?source=<platform>` and `/?source=<platform>` (instagram, youtube, facebook, tiktok).
- Old Emergent URLs (/application, /vital-method-application) redirect in `next.config.mjs`.
- The application (`app/apply/ApplyForm.tsx`) is multi-step, one question per screen; step order
  is `STEPS` in `lib/application.ts` (Nov 28, 2026): name + email ("First things first, who am I talking to?") → age range
  (Under 25 / 25-34 / 35-44 / 45-54 / 55+) → fitness level → main goal (tap: lose fat / build muscle / recomp / get back in
  shape, plus optional details) → "What's gotten in the way before?" (multi; "Other" reveals a required text box,
  `otherObstacle`) → "What would hitting this goal change for you?" → "Obviously coaching is a financial investment. If everything
  was a perfect fit and you were 100% confident that this is the right solution for you, are you in a position to invest into your
  healthiest quality of life?" (tap: A "Yes, I am in a position to invest in my success" / B "Seriously considering it, need to
  understand more first" / C "Not in a position to invest in my success right now"; values yes / maybe / no, `invest`, `INVEST_OPTIONS`; Dec 17, 2026; shown in the coach
  email and sent to the CRM in `details.invest`) → phone + "Instagram or Facebook Handle" (optional; still the `instagram` field:
  a plain handle is saved as "@handle", a name or profile link is kept as typed).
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
- Application look (Dec 17, 2026, class `apply-v3`, "Application v3" block at the end of globals.css; modelled on a funnel Tyler
  liked, in his colours): one squared card with the headline inside it ("APPLY HERE for 1:1 coaching" in Bebas Neue), a small
  capital subline, "5 / 8" count and one progress bar; answers are boxes with A/B/C letter badges (CSS counter); squared fields;
  boxed Back button at the bottom left next to a squared Continue / Submit button. Same look on the homepage (embedded) and on /apply; only what happens after sending differs.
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
  Meta Pixel: only on /challenge, /coachingprogram and /coachingprogram/apply (`lib/pixel.ts`; Lead = challenge sign-up, SubmitApplication = coaching application from the video page; the Privacy Policy lists the pages).
- AI cost log (Dec 16, 2026): every Claude call in `lib/ai.ts` (the calculator's sample day) is logged to the coaching app's
  Supabase table `ai_usage` through the insert-only function `record_ai_usage` (FUNNEL_TOKEN, production only, never blocks),
  so the coach portal's Business tab shows AI costs.
- The coach's application email (`coachEmail` in `lib/email.ts`, full and partial) has one-tap buttons at the top (Dec 16, 2026):
  Text them (when there's a phone), Open in CRM (`https://app.vitalfusioncoaching.com/coach/crm?q=<email>`, which opens their row) and Instagram.
- `/challenge` (Dec 22, 2026) is the landing page for The 90-Day Challenge ads: hidden (noindex, not in the menu), bare header
  (`BARE_PATHS` in SiteChrome). Starts Mon Jan 4, 2027, day 90 = Sat Apr 3; men and women; 20 spots; all 1:1; people can join after
  the 4th. All text in `content/challenge.ts`, page `app/challenge/`, styles scoped to `.ch` at the end of globals.css. At midnight
  ET on Jan 4 (`startsAt`) it switches itself to "Now running, you can still join" (no countdown or dates). NO PRICE on the page or
  in its emails (Tyler's call; the FAQ says he covers it personally). Form (`ChallengeForm.tsx`, rules in `lib/challenge.ts`): goal, age range (since Dec 23), what's stopped you, ready to
  start + okay with paying in one question (Dec 23: "This is paid 1:1 coaching, so it's an investment…", because someone thought it was free; say it's
  paid, never the amount, and never "free to sign up"), then name + phone + email (required) + Instagram/Facebook (optional), with a line agreeing to texts/calls. `/api/challenge`
  emails Tyler ("[Challenge] 🔥 Name signed up", Text them button), emails them a confirmation, saves funnel lead kind `challenge`
  (details: phone, instagram, goal, age, obstacle, start) and sends `coaching.applied` so freebie follow-ups stop. No follow-up sequence:
  Tyler reaches out himself. No client results on this page (Tyler, Dec 22). Since the Dec 22 rewrite the top says what it is ("Online 1:1 coaching")
  and who it's for, followed by two yes/no sections: "What this is" and "Who it's for" (`what`, `who` in content/challenge.ts). Meta Pixel (Dec 22, id 1156864137107076, `lib/pixel.ts`) runs here and on the coaching video page + its application: PageView, plus Lead when a sign-up is sent; never names, contact details or answers; skipped off the live domain and for browsers with Global Privacy Control. The Privacy Policy describes exactly this, so change both together.
- `/challenge/welcome` (Dec 22, 2026) is the hidden (noindex) page people land on right after paying for the challenge: "Congrats. You're in.",
  two motivational lines, 90 boxes with day 1 lit, and "check your email for a message from Commas and open your course". Tyler pastes
  `https://vitalfusioncoaching.com/challenge/welcome` into both Commas challenge products' after-payment redirect. Text in
  `content/challenge.ts` → `welcome`. No Meta Pixel on it. The full 1:1 coaching page stays `/welcome`.
- Challenge confirmation page + guarantee (Dec 24, 2026): the challenge form sends people to `/challenge/confirmed` (hidden): "You're on the list, <name>", Tyler's
  78-second video (`public/video/challenge-next.mp4` + `.jpg`), Text Tyler button, money-back guarantee, FAQ. Copy: `done` and `guarantee` in `content/challenge.ts`;
  the guarantee (`app/challenge/Guarantee.tsx`) also shows on `/challenge` (gold line under the countdown + its own section). Tyler wants the box short (headline + one line);
  the full conditions are in the Terms (content/legal.ts, section 7; Tyler had the "How it works" link removed) and the challenge agreement (coaching-app/lib/agreement.ts, `CHALLENGE_GUARANTEE`): change all three together. It covers the challenge only, not 1:1 coaching.
- Homepage wording for full-time workers (Dec 26, 2026, Tyler): aimed at adults 25 to 45 with a full-time job (say "full-time job", not "busy professionals"). Headline "Work full time? /
  Still get lean.", label "1:1 coaching · Ages 25 to 45", then two short parts under the application: "Sound familiar?" (`familiar`) and "Built around your work week" (`workWeek`), then the story
  "I work full time too." (replaces "Build muscle. Get lean." and "I've been at both ends."). The application and its questions are the same.
