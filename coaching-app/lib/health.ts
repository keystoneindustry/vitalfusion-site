/**
 * Connections check (pure): one line per thing the portal depends on, saying whether it's working and how fresh it is,
 * so a silent failure (like the Instagram numbers stopping) is noticed the day it starts.
 */
export type HealthState = "ok" | "warn" | "down" | "off";
export type HealthRow = { name: string; state: HealthState; detail: string; fix?: string };
export type HealthInput = {
  now: Date;
  stripe: "ok" | "off" | "error";
  commas: "ok" | "off" | "error";
  cal: { connected: boolean; error?: string | null };
  resend: { configured: boolean; at: string | null; note: string | null };
  drive: { configured: boolean; ok: boolean | null; error?: string | null; challenge?: boolean };
  ai: { configured: boolean; lastUsed: string | null };
  instagram: { fetchedAt: string | null };
  competitors: { handles: number; fetchedAt: string | null };
  adSpend: { lastDay: string | null };
  weeklyEmail: { on: boolean; lastWeek: string | null };
};

const hours = (iso: string, now: Date) => (now.getTime() - Date.parse(iso)) / 3600000;
function age(iso: string, now: Date): string {
  const h = hours(iso, now);
  if (h < 1) return "under an hour ago";
  if (h < 36) return `${Math.round(h)} hour${Math.round(h) === 1 ? "" : "s"} ago`;
  return `${Math.round(h / 24)} days ago`;
}

export function healthRows(i: HealthInput): HealthRow[] {
  const key = (name: string, s: "ok" | "off" | "error", env: string, what: string): HealthRow =>
    s === "ok" ? { name, state: "ok", detail: `Connected. ${what}` } : s === "off" ? { name, state: "off", detail: "Not connected.", fix: `Add ${env} in Vercel.` } : { name, state: "down", detail: "The key was refused.", fix: `Replace ${env} in Vercel with a working key.` };
  const rows: HealthRow[] = [key("Stripe", i.stripe, "STRIPE_READ_KEY", "Payments are read live."), key("Commas", i.commas, "COMMAS_API_KEY", "Payments are read live.")];

  rows.push(!i.cal.connected ? { name: "Cal.com", state: "off", detail: "Not connected.", fix: "Add CAL_API_KEY in Vercel." } : i.cal.error ? { name: "Cal.com", state: "down", detail: `Couldn't load calls (${i.cal.error}).`, fix: "Check CAL_API_KEY in Vercel." } : { name: "Cal.com", state: "ok", detail: "Connected. Calls are read live." });

  if (!i.resend.configured) rows.push({ name: "Resend (email numbers)", state: "off", detail: "Not connected.", fix: "Add RESEND_READ_KEY in Vercel." });
  else if (i.resend.note) rows.push({ name: "Resend (email numbers)", state: "down", detail: `Last read failed: ${i.resend.note}`, fix: "Check RESEND_READ_KEY in Vercel." });
  else if (!i.resend.at || hours(i.resend.at, i.now) > 6) rows.push({ name: "Resend (email numbers)", state: "warn", detail: i.resend.at ? `Last updated ${age(i.resend.at, i.now)}; it should update hourly.` : "Hasn't updated yet." });
  else rows.push({ name: "Resend (email numbers)", state: "ok", detail: `Updated ${age(i.resend.at, i.now)}.` });

  if (!i.drive.configured) rows.push({ name: "Google Drive", state: "off", detail: "Not connected, so client folders aren't made.", fix: "Add DRIVE_WEBHOOK_URL and DRIVE_WEBHOOK_SECRET in Vercel." });
  else if (i.drive.ok === false) rows.push({ name: "Google Drive", state: "down", detail: `The Drive script didn't answer properly${i.drive.error ? ` (${i.drive.error})` : ""}.`, fix: "Check the script is deployed for “Anyone” and that its SECRET matches Vercel." });
  else if (i.drive.ok && i.drive.challenge === false) rows.push({ name: "Google Drive", state: "warn", detail: "Your Drive script is an older version, so 90 Day Challenge clients don't get a folder yet.", fix: "Paste in the new script and deploy a new version." });
  else rows.push({ name: "Google Drive", state: "ok", detail: i.drive.ok ? "Connected. The script answered just now." : "Connected." });

  rows.push(!i.ai.configured ? { name: "Claude (audit, message drafts)", state: "off", detail: "No API key, so the content audit and message drafts won't run.", fix: "Add ANTHROPIC_API_KEY in Vercel." } : { name: "Claude (audit, message drafts)", state: "ok", detail: i.ai.lastUsed ? `Key is set. Last used ${age(i.ai.lastUsed, i.now)}.` : "Key is set. Not used from the portal yet." });

  if (!i.instagram.fetchedAt) rows.push({ name: "Instagram numbers", state: "down", detail: "No numbers saved yet.", fix: "The morning task “Instagram numbers for coach portal (via Composio)” should fill them." });
  else if (hours(i.instagram.fetchedAt, i.now) > 36) rows.push({ name: "Instagram numbers", state: "down", detail: `Last updated ${age(i.instagram.fetchedAt, i.now)}; they should update every morning.`, fix: "Check the scheduled task and that Instagram is still connected in Composio." });
  else rows.push({ name: "Instagram numbers", state: "ok", detail: `Updated ${age(i.instagram.fetchedAt, i.now)}.` });

  if (i.competitors.handles === 0) rows.push({ name: "Coaches you watch", state: "off", detail: "No accounts added yet.", fix: "Add some on Social media → Content audit." });
  else if (!i.competitors.fetchedAt) rows.push({ name: "Coaches you watch", state: "warn", detail: "Accounts added; the first pull is Monday morning." });
  else if (hours(i.competitors.fetchedAt, i.now) > 9 * 24) rows.push({ name: "Coaches you watch", state: "down", detail: `Last pulled ${age(i.competitors.fetchedAt, i.now)}; it should run every Monday.`, fix: "Check the scheduled task “Competitor posts for coach portal”." });
  else rows.push({ name: "Coaches you watch", state: "ok", detail: `Pulled ${age(i.competitors.fetchedAt, i.now)}.` });

  if (!i.adSpend.lastDay) rows.push({ name: "Meta ad spend", state: "off", detail: "No ad spend saved." });
  else {
    const days = Math.round((i.now.getTime() - Date.parse(`${i.adSpend.lastDay}T12:00:00Z`)) / 86400000);
    rows.push(days > 2 ? { name: "Meta ad spend", state: "warn", detail: `Stopped ${days} days ago. Costs on the Ads tab are out of date; leads still update.`, fix: "The scheduled task “Meta ad spend for coach portal” is switched off." } : { name: "Meta ad spend", state: "ok", detail: "Up to date." });
  }

  rows.push(!i.weeklyEmail.on ? { name: "Weekly summary email", state: "off", detail: "Turned off.", fix: "Turn it on at the bottom of Business." } : { name: "Weekly summary email", state: "ok", detail: i.weeklyEmail.lastWeek ? `On. Last sent the week of ${i.weeklyEmail.lastWeek}.` : "On. First one goes out Monday morning." });
  return rows;
}

/** How many need attention (down or warn). "Off" is a choice, not a fault. */
export function healthProblems(rows: HealthRow[]): HealthRow[] {
  return rows.filter((r) => r.state === "down" || r.state === "warn");
}
