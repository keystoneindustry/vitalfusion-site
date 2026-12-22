# Vital Fusion coaching app — notes for Claude

Production deploys automatically from the `coaching-app` branch (Vercel production branch). Separate Next.js app (App Router, TypeScript, plain CSS, no extra dependencies) that lives in
`coaching-app/` of the website repo and deploys as its OWN Vercel project (root directory
`coaching-app`). It never touches the marketing site in the repo root. The full product plan is the
"Vital Fusion Coaching App — Full Plan" doc; phase-by-phase status is in the Claude project note
`claude/coaching-app-plan.md`.

- Data: Supabase project "VFCoaching App" (`bcwytsuqudwghxctxoef`). Tables: `profiles` (coach/client,
  linked to auth users), `clients` (the CRM: package length, start/end dates, stage), `client_events`
  (timeline). RLS is on everywhere. The app talks to Supabase over REST with `fetch` (`lib/supabase.ts`):
  database reads/writes run on the server with the secret key, and every page checks who is signed in
  first (`lib/auth.ts`). Never expose the secret key to the browser.
- Sign-in: no passwords. `lib/signin.ts` asks Supabase Auth (admin generate_link) for a one-time token
  and emails our own branded link AND 6-digit code through Resend (`lib/email.ts`). The link opens
  `/auth/confirm`, which needs a tap on "Sign in" (so email scanners can't use up the token). The code is
  typed on `/login` (`signInWithCode`) — needed on iPhone, where a home-screen app has its own cookies and
  email links open in Safari instead. Both set two httpOnly cookies (`lib/session.ts`); the refresh cookie
  lasts 60 days and renews on use. Expired access tokens are refreshed through `/auth/refresh?next=…`.
- Roles: emails in `COACH_EMAILS` are the coach (→ `/coach`); everyone else must have a row in
  `clients` (→ the client app at `/`). Unknown emails get the same "check your email" screen but no email.
- Coach CRM: `/coach` (client list, flags), `/coach/clients/new` (add + invite). On phones the coach side uses a bottom tab bar (`app/coach/CoachTabBar.tsx`: Clients, Check-ins, Habits,
  Forms, ☰ with Resources / Add a client / Settings / Sign out). `/coach/check-ins` lists every client's check-ins (needs reply first); the top menu only shows on desktop. Client tabs are a 4 × 2 button grid on phones. Each client has tabs
  (`app/coach/clients/[id]/layout.tsx` + `ClientTabs.tsx`): Overview (onboarding, meals/training status, timeline),
  Food log, Meals, Training, Details (edit package/stage/notes, resend invite). Server actions in `app/coach/actions.ts`
  (CRM) and `app/coach/clients/[id]/plan-actions.ts` (plans).
- Onboarding (Phase 2): `app/onboarding/` (own layout, no tab bar). Steps in `lib/onboarding.ts`, stored in
  `clients.onboarding_step` (welcome → install → agreement → questions → how_it_works → kickoff → done); pages guard
  with `onboarding/guard.ts` and server actions live in `onboarding/actions.ts`. Agreement wording + validation:
  `lib/agreement.ts` (Tyler's agreement + approved Privacy / Package / Maryland changes; bump AGREEMENT_VERSION when
  wording changes). Signing saves an `agreements` row, builds a PDF (`lib/agreement-pdf.ts` on the tiny writer
  `lib/pdf.ts`), stores it in the private `agreements` storage bucket (`lib/storage.ts`) and emails it to client and
  coach. Any PAR-Q "yes" sets `clients.health_flag` + `health_note`. Questions: `lib/onboarding-questions.ts`
  (answers autosave to `onboarding_responses`). Kickoff booking: Cal.com link with name/email/`metadata[clientId]`
  (`lib/booking.ts`); `app/api/cal/webhook` (HMAC with CAL_WEBHOOK_SECRET, shown on /coach/settings) records
  bookings, reschedules and cancellations. Coach settings (`app_settings`): welcome video link, booking links.
- Food log + AI plan (Phase 3): after onboarding, clients log meals at `/food` (photo shrunk in the browser to
  ≤1280 px JPEG, posted to `app/api/meals`, stored in the private `meal-photos` bucket; table `meal_logs`, helpers in
  `lib/meals.ts`; photos shown through short-lived signed URLs). Plans live in `plans` (one open draft/drafting/failed
  row per client, plus published/archived). Targets come from `lib/targets.ts`, which uses `lib/macros.ts` — a COPY of
  the website's `lib/macros.ts` (keep in sync). The AI (`lib/ai.ts`, Claude API over REST, structured outputs via
  `output_config.format` json_schema — forced tool_choice is NOT supported by the model — schemas made strict by
  `strictSchema`, effort "medium"; ANTHROPIC_API_KEY, optional ANTHROPIC_MODEL) drafts nutrition and training in two parallel calls
  (`lib/plan-draft.ts`); the shapes and cleaning live in `lib/plan.ts`. Meal macros are recomputed from USDA
  FoodData Central (`lib/food-data.ts`, USDA_API_KEY, cached in `food_cache`) unless the match looks implausible next
  to the AI's estimate. Meals and training are separate for the coach: `/coach/clients/[id]/meals` and `/training`
  (`/plan` redirects). The coach always edits a working copy (`workingPlan()` in `lib/plans.ts`: the open draft, or a copy of
  the published plan, or a new empty plan) and publishes each part on its own (`publishPart`: a new published row that
  merges this part with the other part as it was published; targets go with the meals). `partState` (lib/plan.ts) says
  empty / draft / live / changed per part; `revertPartAction` throws away unpublished changes to one part. AI runs:
  `startDraft(client, part)` claims the plan (`status = drafting`, `drafting_part`), then `runDraft` runs via `after()`
  (pages `maxDuration = 300`) and merges its result into the latest saved plan, so the other part's edits survive.
  Builders: `TrainingBuilder.tsx` (live checks from `lib/training-brief.ts`) and `MealBuilder.tsx` (perfect day with
  live totals; new/renamed foods looked up in USDA on save via `fillMissing`), saved by `saveTrainingAction` /
  `saveNutritionAction`. Training drafts get a must-follow brief from the onboarding answers (`trainingBrief`) and one
  automatic fix-up pass if `trainingWarnings` finds problems; leftovers become "Training: …" coach notes. Daily cron
  `app/api/cron/plans` (`vercel.json`, CRON_SECRET) drafts both parts for kickoffs in the next 40 h and emails the
  coach; health-flagged clients are skipped. Publishing moves the client to Active and emails them (per part, first
  time). The client sees targets on Today and meals on Nutrition (`/nutrition`) once meals are live, and the program
  on Training (`/train`) once training is live.
- Calendar, habits & progress (Phase 4): coach habit library at `/coach/habits` (`habits` table; the built-in `kind =
  steps` habit can't be archived) → assigned per client with weekdays (`client_habits`, ticks in `habit_checks`). Weigh-in
  and progress-photo days are `schedules` (weekdays every N weeks, or one date). Due-date logic is pure in `lib/calendar.ts`;
  DB helpers in `lib/habits.ts` and `lib/progress.ts`; `lib/client-days.ts` builds each day's tasks. Coach client tabs
  Habits (assign, 14-day tick grid) and Progress (schedule, weight chart, photo compare). `applyDefaultSchedule()` runs on
  the first publish of a plan (step-goal habit sized from the onboarding steps answer, weigh-ins on Settings' default
  days, photos on the client's `photoDay` answer every N weeks from Settings) and from "Add the starting setup". Client:
  Today shows weigh-in / photos / check-in due and habit ticks (`daily-actions.ts`); no water tracker: water is the built-in
  `kind = water` habit ("Drink N oz of water", added by the starting setup from the plan's water target); Calendar is a week list; Progress has two
  sections (`ProgressTabs`): `/progress/weight` (graph of every weigh-in + weekly average, history; logging at
  `/progress/weigh-in`) and `/progress/photos` (compare + gallery; taking them at `/progress/photos/new`, front/side/back,
  posted to `app/api/progress-photos`, private `progress-photos` bucket). `/progress` redirects to Weight. Tables `weigh_ins`, `progress_photos`, `water_logs`.
- Check-ins & forms (Phase 5): `forms` table (one `kind = checkin` weekly check-in with Tyler's 30 questions in 4 sections, set Nov 11, 2026;
  plus custom forms; question types incl. "Pick any" (`multi`, saved as "A, B") and an optional `section` heading) edited in the coach form builder `/coach/forms` (shapes/validation in `lib/form-schema.ts`,
  safe for the browser; DB in `lib/forms.ts`). Forms go on a client's calendar as `schedules` with `kind = form` +
  `form_id`; the starting setup adds the weekly check-in on the client's `photoDay` ("check-in and progress photos" day).
  Client: Today/Calendar cards → `/check-ins/new/[formId]?date=` (up to 3 days late), list `/check-ins`, view + Tyler's
  reply `/check-ins/[id]`. Submitting (`app/(client)/check-ins/actions.ts`) saves `form_submissions` (with a questions
  snapshot) and runs `processSubmission` (`lib/checkins.ts`) via `after()`: week numbers (weigh-in averages, habit
  adherence, photos), AI review for check-ins (summary, wins, concerns, suggested changes, draft reply in Tyler's voice;
  Tyler's coaching playbook in `lib/playbook.ts`, written Nov 24 from his answers), then emails the `checkin_email` setting with subject "[Check-in] Name · date".
  Coach client tab Check-ins → review page with numbers, AI summary and reply box (prefilled with the draft); sending
  emails the client. Dashboard flags check-ins awaiting a reply.
- Resources: coach manages them at `/coach/resources` (top menu): PDFs and video files (≤50 MB, uploaded straight from the
  browser to the private `resources` bucket through a one-time signed upload URL — `signedUploadUrl` in `lib/storage.ts` —
  because Vercel functions can't take big bodies) or YouTube/Vimeo/Loom links; categories, order, hide/show, unlock by
  coaching week. Table `resources`, helpers `lib/resources.ts`. Clients see `/resources` (locked items show "Unlocks in
  week N") and `/resources/[id]` (embedded video, video player, or "Open the PDF" via signed URL).
- Client app (`app/(client)/`): tabs Today, Calendar, Training (`/train`), Nutrition (`/nutrition`) and a ☰ More
  sheet (`TabBar.tsx`) with Progress, Check-ins, Food log, Resources (`/resources`, Tyler's videos and documents; `/learn`
  redirects), Settings (`/settings`: account, agreement PDF, sign out), Add to home screen (`/install`) and Sign out.
  Sign out always asks first (`app/components/SignOutButton.tsx`).
  Installable PWA: `app/manifest.ts`, icons in `public/icons/`, service worker `public/sw.js`.
- Dates: package math lives in `lib/dates.ts` (end date = start + weeks × 7 − 1 day). Dates are stored as
  plain `YYYY-MM-DD` and handled as UTC so they never shift a day.
- Run `npm test` after touching `lib/`. Design matches the site: dark theme, accent #6a9fc6, gold #ffe7ab,
  phone-first CSS with `@media (min-width: 860px)` for desktop.
- Phones: zoom is off (viewport maximumScale 1 / userScalable false, `NoZoom.tsx` cancels iPhone pinch gestures, `touch-action: manipulation`, text boxes ≥16px so iOS never auto-zooms). `useBottomBarFix` re-lays out the tab bars on launch/return in the installed iPhone app (iOS otherwise leaves a gap under them until a tap). Bottom tab bars hide while a text box has focus (`app/components/useTyping.ts`) so they don't float over the
  keyboard; `body::before` paints a strip behind the iPhone status bar. Check-in answers autosave on the device
  (localStorage `vf-form-<formId>-<date>`) until sent.
- Workout days + calendar (Nov 11): `schedules.kind = workout` with `workout_day` (index into the program's training days);
  coach client tab **Calendar** (`/coach/clients/[id]/calendar`: month grid, day details, add/remove workout days;
  `addWorkoutAction` in progress-actions). Clients see workouts on Today / Calendar → `/train?day=N` opens that workout.
  `workoutName()` in `lib/client-days.ts`.
- Optional weekly 1-on-1 call: after sending a weekly check-in, `/check-ins/[id]` offers "Book a call" (Settings →
  check-in call booking link, prefilled via `bookingUrl`). The Cal.com webhook stores `clients.next_call_at` /
  `next_call_uid` for check-in calls (event title must contain "check"); shown on Today, both calendars.
- Coach Home (Nov 11): `/coach` is Home (flags from `lib/coach-flags.ts`, calls today, each client's today via `loadDays`,
  recent activity); the client list moved to `/coach/clients`. Coach tabs: Home, Clients, Check-ins, Forms, ☰ (Habit
  library, Resources, Add a client, Settings). Each client's **Calendar** tab is where everything is scheduled
  (`AddToCalendar.tsx` → `addToCalendarAction`: workouts, weigh-ins, photos, forms, habits; weekly or once) and listed
  with Remove; the Progress tab only shows weight and photos. Training builder: one collapsible card per workout.
- Nutrition tab (Nov 11): targets + perfect day + "Track your calories" (`TrackingApps.tsx`: Cronometer / MyFitnessPal via
  `/go/[app]`, which redirects to the App Store, Google Play or the website by device). The meal library moved to
  `/meals` (☰ More → Meal library), with "Easing in". The app tour and "How your coaching works" mention both.
- READ FIRST guide (Nov 11): `startHere()` in `lib/resources.ts` picks the published resource with "read first"/"start here"
  in its title (else the first "Getting started" item). It's linked from the onboarding "How your coaching works" step,
  the app tour (Resources slide), Today (first 2 weeks), and the top of Resources. `findGuide()` links "How to Track
  Calories" from the Nutrition tab. Client ☰ More is grouped: Your coaching (Check-ins, Progress, Resources, Meal
  library, Food log) and Account (Settings, Add to home screen — hidden once installed), then Sign out.
- Reminders (Phase 5b, Nov 11): `lib/push.ts` (Web Push without packages: VAPID ES256 JWT + aes128gcm; env VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY, optional VAPID_SUBJECT), `app/api/push` (subscribe / unsubscribe / reminders on-off / test),
  `public/sw.js` push + notificationclick, `app/components/Notifications.tsx` (Settings card; compact prompt on Today).
  `lib/reminders.ts` + `GET /api/cron/reminders` (Bearer REMINDERS_SECRET or CRON_SECRET), meant to run hourly: 8am
  summary and 7pm "still open" nudge in each client's time zone (2-hour catch-up window), deduped by `reminder_log`.
  No notifications → email only for important items (workout/weigh-in/photos/check-in; evening: unsent check-in).
  Coach reply also pushes. Tables `push_subscriptions`, `reminder_log`; `clients.reminders_enabled`.
- Client Training tab: meta line, this-week strip (from workout schedules), today's workout opens by default,
  exercises as "3 × 8–12 reps · rest 90 s", one "Program notes" card.
- The hourly trigger is a Supabase pg_cron job `vf-hourly-reminders` ('0 * * * *') that calls
  https://app.vitalfusioncoaching.com/api/cron/reminders through pg_net with the REMINDERS_SECRET bearer token.
- Custom domain (Nov 12): app.vitalfusioncoaching.com (GoDaddy CNAME `app` → Vercel). APP_URL is set to it in production,
  so email links use it. The old https://vitalfusion-app.vercel.app still works (no redirect, so installed apps keep their sign-in).
- Exercise library (Nov 11): table `exercises` (name unique, category, cue, video_url or uploaded video_path in the private
  `resources` bucket under `exercises/`), coach page `/coach/exercises` (☰ / top menu). Seeded with the builder's
  suggestion names, no videos. `matchExercise()` (`lib/exercise-match.ts`) links a program's exercise to the library
  (exact name, else all library words present, most specific wins); `demosFor()` gives the client Training tab a
  "▶ Watch demo" per exercise. The builder shows "🎬 Demo: …" per exercise; AI drafts are told which names have videos.
- Nov 11: the app tour moved out of onboarding. Welcome step = note/video + "What's next" list. After onboarding,
  Today shows a live tour once (`app/(client)/AppTour.tsx`: dims the screen and highlights each tab via `data-tour`
  attributes on the tab bar, then "Open the guide" → the READ FIRST resource); `clients.tour_seen_at` via
  `markTourSeenAction`; Settings → "Take the app tour again" (`/?tour=1`). The onboarding weight answer becomes the
  first weigh-in. Coach Details tab → "Delete client" (type "delete"): `lib/delete-client.ts` removes storage files
  (meal photos, progress photos, agreement PDFs), the clients row (everything else cascades) and the auth user.
- Portion fitting (Nov 11): `lib/fit.ts` `fitNutrition(content, targets)` resizes ingredient grams (same foods,
  0.35×–3×, least squares with a pull toward the original amounts, rounded to 5 g; household measures rescaled or
  dropped) so the perfect day lands on the targets, then sizes every other library meal like the perfect-day meals of
  its group. Runs automatically after every AI nutrition draft and revision; the coach's Meals tab has "Fit portions
  to targets" (`fitMealsAction`) for existing or hand-edited plans.
- AI Nutrition Assistant (Nov 12): ☰ More → `/assistant` (`app/(client)/assistant/`: page + `AssistantChat.tsx`). Clients ask food
  questions (restaurants, swaps, snacks); `POST /api/assistant` → `lib/assistant.ts` (Claude API with the server-side
  `web_search_20250305` tool, max 3 searches; falls back to no search if web search isn't enabled for the API org; handles
  `pause_turn`). The system prompt carries the client's published targets, goal, allergies, diet style and foods to avoid.
  Chats are NOT stored on the server (only in the phone's localStorage `vf-assistant-<clientId>`; Tyler can't see them, by his
  choice). Limit 20 questions/day per client in the client's time zone: table `assistant_usage` + RPC
  `use_assistant_question` (atomic, returns -1 at the limit) and `refund_assistant_question` (on failure).
- AI spend log (Nov 12): every Claude API call is recorded in `ai_usage` (feature = the JSON schema name, or
  `nutrition_assistant`; tokens; web searches; `cost_usd` estimated by `estimateCost` in `lib/ai.ts` at list prices,
  Sonnet $2 / $10 per million tokens, $0.01 per search). Plan drafts before Nov 12 were backfilled as `plan_draft`.
  The real bill is in console.anthropic.com. Tyler's business dashboard (a Claude Data artifact) reads this table.
- Your why + wins (Nov 12): `clients.why` (from the onboarding "why" answer, copied on submit; backfilled) shows as a slim gold quote under the greeting on Today; tap → `/why` to edit (`saveWhyAction` in `app/(client)/wins-actions.ts`). Coach Overview shows it too.
  Streaks & milestones: pure logic in `lib/milestones.ts` (perfect day = every habit due that day ticked; unfinished today
  never breaks a streak; check-in streak allows the 3-day late window; milestone ladders: habit streaks, perfect days,
  check-ins, check-in streak, weigh-ins, first photos, lb down/up from the first weigh-in by onboarding goal, 1 month /
  halfway / program done). `lib/wins.ts` `loadWins()` computes them and stores newly reached ones once in
  `client_milestones` (+ a "milestone" timeline event); Today shows a 🔥 streak chip, an "All habits done" line in the
  habit list, a celebration card for unseen wins (`WinsCelebration.tsx`); ☰ More → Wins & streaks (`/wins`). Today order (Nov 12): greeting →
  why quote → reply/wins cards → To do today → targets → READ FIRST link (first 2 weeks) → install/notification prompts.
- Grocery list (Nov 12): Nutrition → `/nutrition/grocery` (`GroceryList.tsx`). Pure `lib/grocery.ts` `groceryList(nutrition, days)`
  adds up the perfect day's ingredients × servings × 3/5/7 days, converts cooked rice/pasta/oats/meat/beans to dry/raw
  buying weight (grams; meat & fish in ounces), counts countable items (eggs → dozens, slices, "1 medium" apple), groups by store section. Ticks are
  saved on the phone (localStorage `vf-grocery-<planId>`).
- Monthly progress reports were built and then removed at Tyler's request (Nov 12, "too much clutter"). The empty-ish
  `progress_reports` table is left in the database, unused.
- Before/after share card (Nov 12, coach only): Progress tab → "✨ Share card" → `/coach/clients/[id]/share`
  (`ShareCardMaker.tsx` draws a branded 1080×1350 post or 1080×1920 story on a canvas; pick pose and two photo days,
  headline auto "Down X lb in N weeks" from weigh-ins, optional dates/first name; download, or the share sheet on phones).
  Photos come through `share/photo/route.ts` (coach-only, same-origin so the canvas can export).
- At-risk alerts (Nov 12): `lib/at-risk.ts`. `assessRisk` (pure) → "high" (reach out) or "watch": app not opened 3+ days
  (watch) / 7+ or never (high); nothing logged (habit tick, weigh-in, check-in, photo, meal) 3+ / 7+ days; no habits ticked
  in the last 3 days; missed last check-in (watch) / last 2 (high). 3-day grace after onboarding/start. Only active,
  onboarded clients. `clients.last_seen_at` is now refreshed on every visit (at most every 30 min, in `requireClient` via
  `after()`). Coach Home: "at risk" stat + 🚨 At risk card; Clients list shows the reasons. Daily email to the
  `checkin_email` address at 9am Eastern, subject "[At risk] N clients need a nudge", sent from the hourly reminders job
  (`sendAtRiskDigest`, deduped by `at_risk_digest_log`); nothing is sent when no one is at risk.
- Nutrition & Training tab tours (Nov 12): `app/(client)/FeatureTour.tsx` (generic: steps with a CSS selector each, missing
  targets skipped, scrolls each target near the top and spotlights it; same look as AppTour) with steps in
  `app/(client)/tour-steps.ts` (`NUTRITION_TOUR`: targets → perfect day → grocery list → tracking apps → ☰ More for the meal
  library + AI assistant; `TRAINING_TOUR`: program line → workout cards → warm-up → sets/reps/rest → demo → program notes →
  Calendar tab). Shown once the first time they open /nutrition or /train after that part is live
  (`clients.nutrition_tour_seen_at` / `training_tour_seen_at`, `markFeatureTourSeenAction`); `?tour=1` replays (Settings
  has "Nutrition tour" / "Training tour" buttons). Today shows a green "Your meal plan / training program is ready! Take a
  1-minute tour" card until each tour is seen.
- Starting progress photos (Nov 12): `app/components/StartingPhotos.tsx` card (front/side/back, first thing in the morning,
  fasted; after 11am local it says "do these tomorrow morning") shows on the kickoff-booked screen (end of onboarding) and at
  the top of Today until they have any progress photo. The 8am reminder leads with "📸 Starting progress photos, before you
  eat" (counts as important, so email if no push) and opens `/progress/photos/new`.
- First check-in a week out (Nov 12): the starting setup now starts the weekly check-in and photo schedules at today + 7, so
  the first one is on their chosen day at least a week away (signed up Thursday, picked Sunday → the Sunday after next).
- Pre-launch audit (Nov 20): (1) food-log reminders: before any published plan, `foodLogReminder` sends an 8am "photograph
  everything you eat today" (plus the kickoff call if it's today, and starting photos) and a 7pm nudge only if nothing was
  logged; nothing after the call day. (2) Onboarding nudges: invited clients who haven't finished get one morning push/email on
  days 1, 3 and 6 after the invite (`onboardingNudge`, `ONBOARDING_NUDGE_DAYS`). (3) Kickoff safety net: coach flag when a
  client finished setup but no kickoff time came from Cal.com; Details tab → "Kickoff call" card sets/clears it by hand in
  Eastern (`setKickoffAction`, `zonedTimeToIso` / `isoToZonedInput` in `lib/booking.ts`). Coach flag "stopped partway through
  setup" after 2 days. (4) Time zones: `TimezoneSync` (in the client and onboarding layouts) saves the phone's time zone to
  `clients.timezone` via `saveTimezoneAction` (before this every client was America/New_York). Welcome "What's next" lists starting photos.
- Monthly coaching (Nov 20): `clients.billing` ('package' | 'monthly', also saved on `agreements`). Add/edit client form has
  "How are they paying?": Package (weeks + end date, as before) or Monthly (start date only; "Last day" filled in only when
  they cancel = their last paid day). Monthly = `coaching_weeks` null, `end_date` null → `packageStatus` returns in_progress
  with totalWeeks/daysLeft null ("Week N · monthly", client sees "Week N of your coaching"); no halfway/program-done
  milestones. `coachingSummary()` in lib/client-input.ts. Agreement: month-to-month payment paragraph (cancel anytime in
  writing before the next billing date, service continues through the paid period, no refunds for a started period, coach can
  end with written notice); AGREEMENT_VERSION 2026-11-20. Coach flag for a cancelled monthly client's last day.
- Nov 20: Resources unlock by DAYS after the client's start date (`resources.unlock_days`; `unlocked(r, day)`, `coachingDay()`,
  `unlockLabel()` in lib/resources.ts; client sees "Unlocks in N days"; old `unlock_week` values were converted ×7). The
  Nutrition tab's tracking-guide link respects the unlock. Coach Resources rows have an "Open" link
  (`/coach/resources/[id]/open`, coach-only redirect to a signed URL). Nutrition tab marks Cronometer "⭐ Recommended".
  Day 3 quick check: custom form "Day 3 quick check" (3 questions) found by `quickCheckForm()` (title contains "day 3");
  the starting setup schedules it once at plan-live + 3 days.
- Client view (Nov 21): coach client header → "👁 Client view" (`/coach/clients/[id]/view` sets httpOnly `vf_view_as` =
  client id + readable `vf_view_as_on=1`, 2 h) → the real client app at `/` as that client. `requireClient` accepts a coach
  with that cookie (returns the client, `viewingAs: true`, no last_seen update) and throws `ReadOnlyViewError` for any
  server action (Next-Action header), so nothing can be saved; API routes already reject the coach. `ViewAsBanner` (gold bar,
  "Exit client view" → `/coach/view-exit`) in the client + onboarding layouts; `error.tsx` there (`ClientViewError`) explains
  a blocked save. Opening a check-in reply in client view doesn't mark it seen.
- Nov 23: agreement v2026-11-23 aligned with the website Terms of Service (vitalfusioncoaching.com/terms) and Privacy Policy
  (/privacy): non-refundable once paid (installments owed in full), monthly cancel by emailing tyler@, refund of the unused
  portion only if the coach ends coaching for reasons not caused by the client, no public photos/results without separate
  written permission, Terms + Privacy are part of the agreement (agreement controls on conflict). Login page shows
  "By signing in, you agree to our Terms of Service and Privacy Policy" (links to the website).
- Workout logging (Nov 23, optional for clients): table `workout_sessions` (one row per client + date + program day, `exercises`
  jsonb: name, kind reps|time, sets of {weight lb, reps, seconds}). Pure logic `lib/workout-log.ts` (set cleaning, timed vs reps from
  the plan's reps text, "last time", bests, PRs: the first log of a lift is the baseline, beating it is a PR; tests in
  `tests/workout-log.test.ts`); DB `lib/workouts.ts` (`saveSession` upserts and stores PRs once in `client_milestones` as
  `pr:<lift>:<metric>:<value>`, already marked seen, + timeline event). Client: Training → "📝 Log this workout" per workout →
  `/train/log?day=N[&date=]` (`WorkoutLogger.tsx`, every set, pounds only, last time's numbers as placeholders, draft kept in
  localStorage until saved; saving with no numbers = marked done; edits allowed up to 14 days back); `/train/history` (lift chart,
  PRs, recent sessions, shared `app/components/WorkoutHistory.tsx` + `LiftChart.tsx`). Logged workouts show as done on Today,
  Calendar and coach Home/Calendar (`DayTasks.workouts[].done`). Coach Training tab has "Logged workouts" at the bottom. Logging
  counts as activity for at-risk; the check-in AI gets workouts logged vs scheduled, best sets and new PRs (`weekNumbers`).
- Saved assistant answers (Nov 26): each AI answer has "☆ Save"; the assistant page has Ask / ⭐ Saved tabs. Saved answers
  (title = the question asked, max 50) live only on the phone in localStorage `vf-assistant-<clientId>-saved`, like the chats;
  "Clear chat" doesn't remove them.
- Coach → Legal (Nov 26): `/coach/legal` (☰ More + desktop menu) sends the coaching agreement to someone who is NOT an app client
  (Tyler also coaches people in another app). Form (`LegalForm.tsx`, validated by `parseClientForm`): name, email, phone, package
  (weeks + start/end) or monthly, health questions (PAR-Q) included by default, with a "Leave out the health questions" checkbox (`skipParq`). `sendLegalAction` saves a
  `legal_requests` row (unguessable `token`) and emails `legalRequestEmail` with `/sign/<token>`. `/sign/[token]` is PUBLIC (no
  sign-in, noindex): reuses `AgreementFlow` (`includeParq`, `onSign` props) → `signLegalAction` re-validates, `markSigned`
  (only once), builds the PDF (`agreementPdf` with `withParq` / `signedWhere`; without PAR-Q the sections number II–VII via
  `agreementSections(p, { withParq: false })`), stores it at `agreements/legal/<id>.pdf`, emails it to the signer and to the
  coach ("[LEGAL] ✅ … signed", flags PAR-Q yes). The list shows waiting (opened / not opened, Resend email, Copy link, Cancel)
  and signed (Open PDF via `/coach/legal/[id]/pdf`, Delete). Helpers in `lib/legal.ts`.
- Home base (Nov 26): the coach portal is now Tyler's home base for the whole business (he mainly coaches in another app,
  HubFit). Sections (`app/coach/sections.ts`; desktop top tabs `CoachNav.tsx` `SectionTabs`, phone bar `CoachTabBar.tsx`: Home,
  Coaching, CRM, Legal, ☰ Business / Social media):
  - **Home** `/coach`: "Do today" (calls, lead follow-ups, check-ins to reply, agreements unsigned 2+ days, at-risk clients,
    other coaching flags) + "How the business is running" (leads and applications last 7 days, revenue, followers) + section cards.
  - **Coaching app** `/coach/app` = the old coach home (flags, calls, clients today, activity). Its pages (Clients, Check-ins,
    Habits, Exercises, Forms, Resources, Settings) keep their URLs and get a second row of links (`CoachingSubNav`).
  - **CRM** `/coach/crm`: one row per person from `funnel_leads` (the website writes every calculator, meal plan, grocery list,
    blueprint signup and application there; applications carry phone/instagram/goal in `details`) joined by email with
    `crm_leads` (Tyler's status new/contacted/talking/call_booked/client/not_fit, notes, follow-up date, last contacted; also
    leads added by hand, email optional). "Client" is automatic when the email is an app client (stage not lead) or signed a
    Legal agreement. Pure logic + follow-up rules in `lib/crm-logic.ts` (`buildPeople`, `followUps`: applied and not contacted →
    follow-up date due → hot calculator lead this week → 2+ freebies in 2 weeks → reached out 4+ days ago; tests
    `tests/crm.test.ts`); DB in `lib/crm.ts`; `LeadCard.tsx`, `AddLead.tsx`, `actions.ts`.
  - **Business** `/coach/business`: Stripe revenue (`lib/stripe.ts`, restricted read-only key in env `STRIPE_READ_KEY`, charges
    for the last 6 months net of refunds; shows setup steps until the key exists), leads per week, lead → applied → client,
    sources, signup types, AI costs this month (`ai_usage`).
  - **Social media** `/coach/social`: Instagram account totals (28 days), follower chart and recent posts from
    `social_snapshots` (one row per day). Written every morning (6:41 ET) by the scheduled Claude task "Instagram numbers for
    coach portal" (Ootto `account_insights` → Supabase insert); `lib/social.ts` reads it. The app never calls Instagram itself.
  The older Claude dashboards (Business Dashboard, Instagram Analytics artifacts) still exist separately.
- Lead magnets tab (Nov 26): `/coach/magnets` (desktop top tab; phone ☰ More). One card per freebie on the website
  (`MAGNETS` in `lib/lead-magnets.ts`: calculator, 60-day meal plan with its two versions, grocery list, blueprint; each
  lists its funnel kind, the Resend event(s) the site sends, and the delivery email's subject): signups (live from
  `funnel_leads`), delivery-email counts, and the Resend automation(s) whose trigger matches, with run counts and each
  email step ("Day N: subject, X delivered of Y sent"). Pure logic + tests: `emailSteps` walks a Resend workflow and adds up
  the waits, `countBySubject`, `buildMagnets` (`tests/lead-magnets.test.ts`). Resend data needs env `RESEND_READ_KEY`
  (a FULL ACCESS key; the normal RESEND_API_KEY is send-only): `lib/resend-read.ts` copies sent emails (subject + last
  event only, no recipients) into `email_log` and automations into `email_automations`, at most every 15 min
  (`sync_state` row "resend"; first visit syncs inline, later ones in `after()`). Without the key the tab shows signups
  and setup steps. Open/click tracking is off on the Resend domain, so only sent/delivered/bounced are meaningful.
- Nov 27: tab order is Home, Business, CRM, Social media, Legal, Lead magnets, Coaching app (phone bar: Home, Business, CRM,
  Social; ☰: Legal, Lead magnets, Coaching app). Upcoming calls: `lib/cal.ts` reads Cal.com's API
  (`GET /v2/bookings?status=upcoming`, env `CAL_API_KEY`, header `cal-api-version: 2024-08-13`; `toCalls` / `byDay` pure,
  `tests/cal.test.ts`); `app/coach/CallSchedule.tsx` shows them by day on Home (under the business numbers) and on Business
  (with setup steps until the key exists), always with an "Open Cal.com" link (app.cal.com/bookings/upcoming). The Cal.com
  webhook is still only for app clients' kickoff / check-in calls. Resend's REST automation shape is `steps` + `connections`
  ({from,to,type}; config keys snake_case), not `next`/`branches`: `emailSteps(steps, connections)` handles both. The hourly
  reminders cron also runs `syncResend()` so Lead magnets numbers stay fresh.
- Ads report (Nov 27): Business tab → "📣 Ads" (`lib/ads.ts`, tests `tests/ads.test.ts`). The website saves which Meta ad
  each lead came from in `funnel_leads.details` (campaign, adset, ad, ad_id; see the site's `lib/attribution.ts`; the line to
  paste into each ad's URL parameters is `AD_URL_PARAMETERS`). `buildPeople` gives each Person `ad` (from their earliest
  signup that has ad details) and `firstSource`. `adsReport(people, spend, bookedEmails)`: one row per ad (by ad id, else
  campaign + ad name) with leads → qualified (applied, or CRM status talking+, or booked) → booked a call (CRM status
  call_booked, or their email has a Cal.com booking: `loadBookedEmails()` in lib/cal.ts) → clients; plus a row for Facebook-ad
  leads from before per-ad tracking, and a total. Spend comes from table `ad_spend` (day, ad_id, names, spend, impressions,
  clicks), meant to be filled daily by a scheduled Claude task once Meta Ads is connected; until then costs show "–".
- Ads tab (Nov 27): the Ads report moved off Business to its own section `/coach/ads` (tab right after Business; phone
  bar is now Home, Business, Ads, CRM with Social media, Legal, Lead magnets, Coaching app under ☰). Ranges: last 7 / 30
  days / all time (`AD_RANGES`; a lead counts by first signup date, spend by day). Shows totals, by campaign
  (`byCampaign`), each ad with funnel steps + cost per step, impressions / clicks / cost per click when `ad_spend` has
  rows, lead names, and the URL-parameters line for new ads. Ad names from `ad_spend` (Meta's current name) win over the
  name the link carried.
- Strategy session pre-call email (Nov 28): `lib/precall.ts`, run from the hourly reminders cron. Reads upcoming Cal.com
  bookings (`loadUpcomingCalls`, CAL_API_KEY), picks strategy sessions (title contains "strateg") starting in 30 min–4.5 h
  (`duePrecalls`; hourly job → lands ~3.5–4.5 h before; late bookings still get it if 30+ min away), claims each booking
  in `precall_emails` (booking_uid pk) and sends `precallEmail` (lib/email.ts: time in the attendee's Cal.com time zone,
  YouTube thumbnail or a button, join link, reply-to Tyler; Resend Idempotency-Key `precall-<uid>`). Video link =
  setting `precall_video_url`, edited at the bottom of the Business tab (`app/coach/business/PrecallForm.tsx` + `precall-actions.ts`; empty = off, "Send me a test email"); the coach Settings form never touches it.
  The cron's JSON response includes `precall` (visible in Supabase `net._http_response`). Tests `tests/precall.test.ts`.
- Legal payment plan (Nov 30): coach Legal form → Package → "How are they paying?" Paid in full / Payment plan (monthly):
  total, number of payments (2–36), first due date, live schedule preview (warning above 4 payments: TILA's four-installment
  rule). Saved on `legal_requests.plan_total / plan_payments / plan_first_due` (check constraint: all or none, package only).
  `PackageTerms.plan` → `planParagraph` in lib/agreement.ts lists every payment (`planSchedule`: equal payments, last absorbs
  rounding, same day each month clamped to month end) and states no interest/late fees, payment authorization, early payoff,
  full total owed, pause after 7 days late, balance due after 30 days late. Only the Legal tab offers it (not app onboarding).
  No Stripe automation yet: Tyler charges the payments himself.
- **Trainerize switch (Dec 7, 2026)**: Tyler now coaches in Trainerize (habits, weight, nutrition, training, photos AND weekly
  check-ins, using Trainerize's own check-in forms). This app is the client's front door only. `lib/mode.ts`
  `TRACKING_IN_APP = false` turns off: daily reminders (`wantsReminders`), the at-risk digest (`watched`), the AI plan-draft
  cron, and the "publish their plan" coach flag. The tracking code and coach screens are still in the repo; the old client
  screens (/calendar, /train, /nutrition, /food, /meals, /check-ins, /progress, /wins, /why, /assistant, /plan, /learn)
  redirect to `/` in `next.config.mjs`. Onboarding is now 3 steps (`lib/onboarding.ts`: agreement → questions → kickoff; the
  old welcome / install / how_it_works values map onto them via `LEGACY`; DB default is `agreement`).
  Client app: tabs Home, How it works (`/guide`), Resources, ☰ (agreement PDF, Settings, Add to home screen, Sign out).
  **Home `/` is the start page** (`app/(client)/page.tsx`, modelled on Will Nelson's "welcome page" flow): welcome line
  (+ welcome video until set up) → "Today" (the 3 onboarding steps as tasks, from `todayTasks`; "Day 1 done" when finished) →
  "Get set up in Trainerize" (hand ticks) → Your first 2 weeks (kickoff time once booked) → How check-ins work (their day =
  the onboarding `photoDay` answer via `checkinDay`; Tyler replies by the next day; "Book a 1-on-1 call" = the check-in
  booking link) → How to reach me (24/7 messaging) → links. `/guide` is Tyler's "How your coaching works" PDF as a page
  (meals, routine, your part / my part, weigh-ins, photos, shopping list, start-strong checklist). Hand ticks live in
  `clients.start_ticks` (jsonb `{key: true}`; keys/groups in `lib/start.ts` `TICK_GROUPS`; `TickList.tsx` +
  `setTickAction` in `start-actions.ts`). Tests `tests/start.test.ts`. Trainerize emails its own download invite when Tyler
  adds the client there, so add them in Trainerize BEFORE inviting them here. No FAQ yet (Tyler will send the questions).
  Copy says "in Trainerize" without tab names, because the exact Trainerize screens weren't confirmed.
- Coach side trimmed (Dec 7, 2026, same day): Coaching app section = Overview, Clients, Resources, Settings. Check-ins, Habits,
  Exercises, Forms and each client's Food log / Meals / Training / Calendar / Habits / Progress / Check-ins / Share tabs are out
  of the menus and redirect (`next.config.mjs`: `RETIRED_COACH`, `RETIRED_CLIENT_TABS`); their code is still in the repo, unused.
  A client now has two tabs: Overview (onboarding steps + answers, a Trainerize card with their check-in day, kickoff and what
  they've ticked off, timeline) and Details. `/coach/app` is the client-setup dashboard: stats, "Needs you" (`coachFlags(current,
  today)` in lib/coach-flags.ts, now pure and tested in `tests/coach-flags.test.ts`: add to Trainerize, health YES, invite
  unopened 3+ days, stopped partway 2+ days, no kickoff time, build the plan before the kickoff, renewals), one row per client
  (Agreement / Form / Kickoff chips, kickoff time, check-in day, their Trainerize checklist count, last opened) with the coach
  tick `clients.in_trainerize` (`TrainerizeTick.tsx` → `setInTrainerizeAction`, timeline event `trainerize`), upcoming
  kickoffs, recent activity and the new-client steps. Home's "Do today" lists the first 4 coaching flags. Coach Settings only
  saves the welcome video, kickoff link and 1-on-1 call link.
- Resources switched off (Dec 7, 2026, Tyler: "remove all for now"): all 12 guides are unpublished (files kept). The client
  Resources tab and Home link only show when at least one resource is published (`ClientLayout` → `TabBar resources`), so
  republishing brings them back. Coach Resources is out of the sub-menu; it's linked from the bottom of coach Settings.
- Check-ins tab + food assistant kept (Dec 7, 2026): client tabs are Home, Check-ins (`/check-in`), Food AI (`/assistant`),
  How it works (`/guide`), ☰ (Resources when any is published, agreement PDF, Settings, Add to home screen). `/check-in`
  (`app/(client)/check-in/page.tsx`): "Book a 1-on-1 call" at the top (the `checkin_link` setting via `bookingUrl`; shows the
  next booked call from the Cal.com webhook), then the basics (their day, in Trainerize, reply by the next day), the steps,
  a note that weeks 1 and 2 have their own shorter check-ins, and "text me". Tyler's Trainerize check-in forms end with a
  question sending clients here to book, so keep this link working. The assistant no longer reads plan targets (they're in
  Trainerize): `profileFor` passes `targets: null` and the prompt tells it to use numbers the client types, never to guess.
  Welcome video: top of Home until setup is done. Clients text Tyler's personal number (not shown in the app).
- Resources back (Dec 7, 2026, later the same day): coach Resources is in the Coaching app sub-menu again (upload PDFs / videos
  or add video links, categories, order, hide/show, unlock after N days). Client tabs are Home, Check-ins, Food AI, Resources,
  ☰. Client `/resources`: "Start here: How your coaching works" (→ `/guide`, which has a "← Resources" link and keeps the
  Resources tab lit) pinned first, category chips with counts, "New this week" (unlocked items added in the last 7 days, max 3),
  then each category. The tab always shows, even with nothing published. The 12 older guides are still hidden (unpublished)
  until Tyler switches them on; some were written for the old in-app tracking.
- **Coaching app section removed from the coach side (Dec 7, 2026, evening)**: Tyler now runs clients in Trainerize (onboarding
  form, check-in forms, tracking) plus a Commas studio (coaching info + education). The coach portal's sections are Home,
  Business, Ads, CRM, Social media, Legal, Lead magnets. `/coach/app`, `/coach/clients`, `/coach/resources`, `/coach/settings`
  (and the earlier retired pages) redirect to `/coach`; Home no longer loads clients or coach flags. The client app and all
  its code still exist but nobody is invited (0 clients). **Legal stays** and is independent of the client app: the Legal tab
  emails a signing link (`/sign/[token]`) and sends back the signed PDF.
- **Coach portal redesign (Dec 16, 2026)**: Tyler mostly uses it on his computer. Shell = left sidebar on a computer
  (`CoachNav.tsx`, icons from `sections.ts`, gold counts from `badges.ts`: leads to follow up, agreements waiting), slim top
  strip + bottom bar on phones (`CoachTabBar.tsx`). All portal styling is in `app/coach/coach.css`, scoped under
  `.coach-shell` (it also restyles the shared `.card / .btn / .field / .chip / .pill / .notice` there, so Legal's forms match
  without code changes); breakpoint 900px. Shared pieces in `app/coach/ui.tsx`: `PageHead`, `Stats`/`Stat`, `Panel`, `Bars`
  (stacked), `Meter`, `Funnel`, `LineChart`, `pct`. No emoji in headings; numbers use tabular figures. Setup-instruction
  boxes (Stripe, Cal.com, Resend) and the Ads "Tracking a new ad" box were removed at Tyler's request (the URL-parameters
  line is still `AD_URL_PARAMETERS` in lib/ads.ts). Legal works exactly as before (form left, lists right on wide screens).
  `loadFunnel`, `loadCrmRows`, `clientEmails`, `listLegalRequests` are wrapped in React `cache()` so layout + page share reads.
- **Revenue = Stripe + Commas (Dec 16, 2026)**: `lib/revenue.ts` (`loadAllRevenue` → months with a stripe/commas split,
  `combine` is pure, tests `tests/revenue.test.ts`; `money`). `lib/commas.ts` reads Commas payments (the API is FanBasis:
  `GET https://www.fanbasis.com/public-api/checkout-sessions/transactions`, header `x-api-key`, env `COMMAS_API_KEY`, amounts in
  dollars, minus `refunds[].amount`). Without the key the pages show Stripe only and say so. `lib/stripe.ts` keeps
  `loadStripeCharges` + `toPayments`.
- **AI costs card (Dec 16, 2026)**: nothing in this app calls Claude any more, so the card now shows the website's
  Nutrition Plan Calculator usage: the site's `lib/ai.ts` logs each call through the token-checked, insert-only Supabase
  function `record_ai_usage(p_token, p_feature, p_model, p_input_tokens, p_output_tokens)` (same FUNNEL_TOKEN as
  `record_funnel_lead`; cost worked out in SQL at list prices) as feature `calculator_sample_day`. Names for features:
  `lib/ai-features.ts`.
- **Content audit (Dec 16, 2026)**: Social media has two pages (`SocialTabs.tsx`): Numbers and `/coach/social/audit`. Numbers
  half is pure (`lib/content-audit.ts`, tests `tests/content-audit.test.ts`): `mergePosts` (newest numbers per post across
  every `social_snapshots` row), `auditStats` (posts under a day old left out; median views, saves/shares per 1,000 views,
  by format, comment-keyword posts vs the rest, reels by watch time, most viewed / most saved). AI half
  (`lib/content-ai.ts`): `researchTrends` (Claude with web search, up to 5 searches; real page links are taken from the
  search results, never from the model's text) then `writeAudit` (JSON: summary, working, not_working, trends,
  client_needs, 8 ideas with hook / script / on-screen text / caption / CTA). Tyler's brand facts, ideal client, beliefs,
  real comment keywords and voice rules live in `lib/voice.ts` (edit there). "Run" button → `runAuditAction` saves a
  `content_audits` row (running) and does the AI work in `after()`; the page refreshes every 6 s until done; a run older
  than 7 minutes counts as failed; one run per 5 minutes. Usage is logged to `ai_usage` (content_trends, content_audit).
  Instagram numbers now come from Composio, not Ootto (scheduled task "Instagram numbers for coach portal (via Composio)").
- **Portal additions (Dec 16, 2026, evening)**. Sections are now Home, Business, Ads, CRM, Clients, Social media, Legal, Lead magnets.
  - **Clients** `/coach/roster` (the old `/coach/clients` pages are still dormant, so the roster has its own address): built from
    SIGNED agreements (`legal_requests`) + payments matched by email or full name (`lib/roster.ts`, pure, tests
    `tests/roster.test.ts`; loader `lib/clients-roster.ts`, `loadRevenueOnce` shares one Stripe/Commas read per page). Status
    active / ending (≤14 days) / upcoming / ended, "Week N of M", paid so far, payment-plan instalments marked paid in order
    (late / due within 7 days), monthly clients flagged after 35 days without a payment, "Paid, no agreement on file" list.
    Tyler's note + a monthly client's last day live in `client_roster` (keyed by the agreement id). Home's "Do today" leads
    with payments late/due and clients finishing within 14 days. `Pay` now carries the payer's `email`.
  - **Goals**: settings `goal_revenue / goal_clients / goal_leads` (form at the bottom of Business, `GoalsForm.tsx`,
    `portal-actions.ts`); Home shows pace (`pace()` in lib/roster.ts, `Goals.tsx`; gold mark = where on-pace would be today).
  - **Strategy call results**: Business lists the last 45 days of past strategy sessions from Cal.com (`loadPastStrategyCalls`,
    title contains "strateg") with Showed / No-show / Became a client buttons (`OutcomeButtons.tsx` → table `call_outcomes`);
    show rate = of calls marked, close rate = of those who showed (`callStats`, tests in `tests/weekly.test.ts`).
  - **Weekly summary email**: `lib/weekly.ts`, sent from the hourly reminders cron on Monday 7 to 9am Eastern, once
    (`weekly_email_log` claims the week), to the first COACH_EMAILS address; setting `weekly_email` on/off and a "send now"
    test button in the goals form. Covers last Mon–Sun: revenue, leads, applications, calls, new clients, best source, best
    post, followers, goals pace, and this week's calls / follow-ups / renewals / payments.
  - **CRM "Draft a message"** (`crm/DraftMessage.tsx` → `draftLeadMessageAction` → `lib/lead-draft.ts`): Claude writes the next
    DM/text and an email version from the lead's history, Tyler's notes and an optional pasted last message, following
    `lib/dm-playbook.ts` (a condensed copy of the project note `claude/dm-setter-playbook.md`: keep them in step). Nothing is
    sent; no contact details go to the AI. A CRM search with exactly one match opens that row (the website's application
    email links to `/coach/crm?q=<email>`).
  - **Competitor watch**: setting `watch_handles` (form on the Content audit page, `HandlesForm.tsx`, up to 10); table
    `competitor_posts` is filled every Monday 5:38am ET by the scheduled Claude task "Competitor posts for coach portal"
    (Composio → ScrapeCreators, about $0.001 an account). `lib/competitors.ts` ranks each post against that account's own
    typical views; the standouts show on the audit page and are passed to the content audit AI as a second idea source.
- **Clients tab: add and edit (Dec 16, 2026, night)**: "+ Add a client" (`roster/AddClient.tsx` → `addClientAction`) saves a
  hand-added client in table `roster_clients` (name, optional email/phone, package weeks or monthly, start, optional payment
  plan, note). Each row's Details form (`ClientRow.tsx` → `saveClientAction`) changes type, start, length, end date, a monthly
  client's last day and notes. For agreement clients the term change is stored as an override on `client_roster` (billing,
  coaching_weeks, start_date, end_date; cleared again when it matches what they signed) and the signed agreement is never
  touched; "Remove from clients" sets `client_roster.hidden` for them and deletes the row for hand-added ones.
  `buildRoster` applies overrides first, then keeps one record per email (newest start); clients without an email stay separate.
- **New-client flow; Legal folded into Clients (Dec 17, 2026)**: the Legal tab is gone from the menu (`/coach/legal` redirects to
  `/coach/roster`; `/coach/legal/[id]/pdf` and the resend / cancel actions in `app/coach/legal/` are still used). Clients →
  "+ Add a client" → `/coach/roster/new` (`NewClientForm.tsx`, two steps): 1) who, length of coaching (quick picks 3/6/12
  months, 12 weeks, month to month; weeks or months; end date worked out, can be typed over), how they're paying: Paid in
  full / Paid in full with Klarna (outside lender) / In-house payment plan / Money down + payment plan (total, money down +
  its due date, 2 to 36 monthly payments that may run past the end of coaching, live schedule); 2) review: summary + the
  agreement exactly as they'll sign it (payment paragraph shown first; health questions always included), "Add client and
  send agreement" (or untick to add without an agreement → `roster_clients`). Checks and term maths are pure in
  `lib/new-client.ts` (tests `tests/new-client.test.ts`); `addClientAction` inserts the `legal_requests` row (new columns
  `pay_method`, `price_total`, `plan_down`, `plan_down_due`, `drive_folder_id`, `drive_folder_url`), emails the link and makes
  the Drive folder. Agreement wording (`lib/agreement.ts`, AGREEMENT_VERSION 2026-12-17, written by Claude and NOT yet
  reviewed by a lawyer): plan paragraph now handles a Down Payment and says the plan continues after the Term ends when it
  does; paid-in-full paragraphs for `direct` and `financed` (third-party financing is between client and lender). Old rows
  (no pay_method) read exactly as before. Clients page shows "Waiting for signature" (resend, copy link, cancel) and each
  signed client's "Signed agreement (PDF)" and "Google Drive folder" links.
- **Google Drive (Dec 17, 2026)**: `lib/drive.ts` posts to a Google Apps Script web app Tyler deploys under his own account
  (script + steps in `docs/google-drive-setup.md`; env `DRIVE_WEBHOOK_URL`, `DRIVE_WEBHOOK_SECRET`). `folder` makes or finds
  "Clients/<client name>" when the agreement is sent; `pdf` saves "Signed Coaching Agreement - <name>.pdf" there when they
  sign (the folder is made then if it wasn't). Without the env vars everything else works and the Clients page says Drive
  isn't connected.
- **Dec 17, 2026 (afternoon) additions**:
  - **Client documents**: an opened client row loads its Google Drive folder's files (`roster/ClientDocs.tsx` →
    `clientDocsAction` → `listFolder` in lib/drive.ts; the Apps Script needs the `list` + `ping` actions, see
    docs/google-drive-setup.md; an older script answers "Unknown action" and the row says to update it). A client with no
    folder linked gets "Find or make their folder" (finds the folder with their exact name, else creates it);
    `roster_clients` has `drive_folder_id/url` for hand-added clients.
  - **Lead scoring**: `lib/lead-score.ts` (pure, tests in `tests/portal-extras.test.ts`): 0 to 100 from applied (+40), started
    the application (+20), calculator rating, 2+ freebies, status, recency, ad, contact details, minus for going quiet.
    Hot ≥ 55, warm ≥ 28. CRM rows show "Hot 71" / "Warm 37" (reasons in the opened row), a "Best leads" filter sorts by
    score, and Home's follow-ups are ordered: applications and dated follow-ups first, then by score.
  - **Money coming in** (Clients page): `moneyComing()` in lib/roster.ts: unpaid plan instalments (late ones count in the
    current month), expected monthly-client income for the next 6 months, total owed, next payments due. Payment plans of
    clients whose coaching has finished are included, and `paymentsDue` now covers them too.
  - **Connections check**: `lib/health.ts` (pure) + `lib/health-load.ts` + `app/coach/Health.tsx` at the bottom of Home
    (#health): Stripe, Commas, Cal.com, Resend, Google Drive (live ping, 5 s), Claude key, Instagram numbers (stale after
    36 h), coaches you watch (stale after 9 days), Meta ad spend (stale after 2 days), weekly email. Anything "down" or
    "warn" also shows as a yellow line at the top of Home. "Off" is treated as a choice, not a fault.
- **90-Day Challenge leads** (Dec 22, 2026; website /challenge): `funnel_leads` kind `challenge`. Treated like an application everywhere
  (`isApplication()` in lib/crm-logic.ts: follow-ups, lead score, Home and weekly counts), tagged "Challenge" on CRM rows, with its own
  "90-Day Challenge" filter (`/coach/crm?show=challenge`).
- **90 Day Challenge tab (Dec 22, 2026)** `/coach/challenge`: everyone in the challenge lives here, not on Clients (Clients shows a line
  linking over; "Money coming in" still counts everyone). A challenge client = a `legal_requests` row with `program = 'challenge'`.
  "Send forms" → `/coach/challenge/new[?lead=<email>]` reuses `NewClientForm` (`challenge` + `prefill` props: fixed 90 days, day 1 =
  `nextStart()` (Jan 4, then Mondays), saved prices) → `addClientAction(input, send, "challenge")` (server forces 90 days + PAR-Q;
  moves a "new" CRM lead to "talking"). Same `/sign/[token]` page: PAR-Q + agreement; the only wording change is
  `PackageTerms.program` → "90 days of online coaching (The 90-Day Challenge)" (AGREEMENT_VERSION 2026-12-22). NO payment step
  anywhere in the forms or their emails (Tyler, Dec 22: he sends the payment link himself): "Text / Copy payment link" on the person's
  row until they've paid (`payLinkFor`, `payText`; settings `challenge_price`, `challenge_plan_total`, `challenge_plan_payments`,
  `challenge_pay_url`, `challenge_plan_url`, edited at the bottom of the tab). Their Drive folder goes in "90 Day Challenge" →
  "Clients 90 Day Challenge" (script action `challenge-folder`; an older script says "Unknown action", so no folder is made, Health
  warns, and "Make their Drive folder" on the row makes it later with the signed PDF inside). Pure logic in
  `lib/challenge.ts` (`buildChallenge` wraps `buildRoster` for payment matching, `moneyState`, `challengeNeeds` = "Needs you" + Home's
  Do today, `challengeLeads`; tests `tests/challenge.test.ts`), DB in `lib/challenge-data.ts`, actions in `app/coach/challenge/actions.ts`.
  Table `challenge_progress` (legal_id pk): Tyler's ticks (in_trainerize, form_done, plan_live, paid_by_hand, health_ok), check-in group
  (A Sunday, B Wednesday), weekly check-ins 1 to 13 (done / missed). Notes and day-1 changes of signed people go in `client_roster`;
  before signing, a new day 1 is written to the agreement itself. Rules: no meal photos, no onboarding call, never show the price on the
  public page or in ads.
