/**
 * Where clients do their day-to-day tracking.
 *
 * Since Dec 7, 2026 Tyler coaches in Trainerize: habits, weight, nutrition, training plans, progress
 * photos and weekly check-ins all happen there. This app is the client's front door: the start page,
 * the coaching agreement, the onboarding form, booking the kickoff call, and resources.
 *
 * While this is false: the client tab bar shows only Home / How it works / Resources / Account, the old
 * tracking screens redirect to Home (next.config.mjs), no daily reminders or at-risk emails go out, and
 * the AI doesn't draft plans before kickoff calls. The tracking code is still in the repo.
 */
export const TRACKING_IN_APP = false;

/** The app clients track in, as shown to them. */
export const TRACKING_APP_NAME = "Trainerize";
