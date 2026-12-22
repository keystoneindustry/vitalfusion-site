/**
 * Monday morning summary email to Tyler: how last week went and what this week needs.
 * `weekRange` and `weeklyEmail` are pure; `sendWeeklyEmail` gathers the numbers and sends once per week.
 */
import { loadOutcomes, callStats } from "./call-outcomes";
import { loadPastStrategyCalls, loadUpcomingCalls } from "./cal";
import { loadRoster } from "./clients-roster";
import { mergePosts } from "./content-audit";
import { loadPeople } from "./crm";
import { followUps, isApplication } from "./crm-logic";
import { addDays, formatDate, todayIn } from "./dates";
import { button, card, esc, sendEmail } from "./email";
import { env } from "./env";
import { money } from "./revenue";
import { pace } from "./roster";
import { getSettings } from "./settings";
import { followerHistory, postSnapshots } from "./social";
import { db } from "./supabase";

/** The Monday–Sunday week before `today`, and the one before that. */
export function weekRange(today: string): { start: string; end: string; prevStart: string; prevEnd: string; thisMonday: string } {
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  const thisMonday = addDays(today, -((dow + 6) % 7));
  return { thisMonday, start: addDays(thisMonday, -7), end: addDays(thisMonday, -1), prevStart: addDays(thisMonday, -14), prevEnd: addDays(thisMonday, -8) };
}

export type WeeklyData = {
  range: string;
  revenue: number;
  revenuePrev: number;
  leads: number;
  leadsPrev: number;
  applications: number;
  calls: { held: number; showed: number; closed: number; unmarked: number };
  newClients: string[];
  bestSource: { name: string; leads: number } | null;
  bestPost: { hook: string; views: number; saves: number; link: string | null } | null;
  followers: { now: number; change: number } | null;
  ahead: { calls: number; followUps: number; ending: string[]; paymentsDue: string[] };
  goals: { label: string; line: string }[];
  link: string;
};

const diff = (a: number, b: number, fmt: (n: number) => string = String) => (a === b ? "same as the week before" : `${a > b ? "up" : "down"} from ${fmt(b)}`);

export function weeklyEmail(d: WeeklyData): { subject: string; html: string; text: string } {
  const rows: [string, string, string][] = [
    ["Revenue", money(d.revenue), diff(d.revenue, d.revenuePrev, money)],
    ["New leads", String(d.leads), diff(d.leads, d.leadsPrev)],
    ["Applications", String(d.applications), ""],
    ["Strategy calls", String(d.calls.held), d.calls.held === 0 ? "" : `${d.calls.showed} showed, ${d.calls.closed} closed${d.calls.unmarked ? `, ${d.calls.unmarked} not marked yet` : ""}`],
    ["New clients", String(d.newClients.length), d.newClients.join(", ")],
  ];
  if (d.followers) rows.push(["Instagram followers", d.followers.now.toLocaleString("en-US"), `${d.followers.change >= 0 ? "+" : ""}${d.followers.change} on the week`]);
  const highlights: string[] = [];
  if (d.bestSource) highlights.push(`Most leads came from ${d.bestSource.name} (${d.bestSource.leads}).`);
  if (d.bestPost) highlights.push(`Best post: “${d.bestPost.hook}” with ${d.bestPost.views.toLocaleString("en-US")} views and ${d.bestPost.saves} saves.`);
  const ahead: string[] = [];
  if (d.ahead.calls) ahead.push(`${d.ahead.calls} call${d.ahead.calls === 1 ? "" : "s"} booked in the next 7 days.`);
  if (d.ahead.followUps) ahead.push(`${d.ahead.followUps} lead${d.ahead.followUps === 1 ? "" : "s"} to follow up with.`);
  if (d.ahead.ending.length) ahead.push(`Finishing within 14 days: ${d.ahead.ending.join(", ")}. Time to talk about renewing.`);
  if (d.ahead.paymentsDue.length) ahead.push(`Payments to collect: ${d.ahead.paymentsDue.join("; ")}.`);
  if (ahead.length === 0) ahead.push("Nothing urgent on the list.");
  const cell = "padding:9px 0;border-bottom:1px solid #2a2d35;vertical-align:top";
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:4px 0 6px">${rows
    .map(([a, b, c]) => `<tr><td style="${cell};color:#a9aeb8">${esc(a)}</td><td style="${cell};text-align:right;white-space:nowrap"><b style="color:#ffffff;font-size:17px">${esc(b)}</b>${c ? `<br><span style="color:#8d939e;font-size:13px">${esc(c)}</span>` : ""}</td></tr>`)
    .join("")}</table>`;
  const list = (items: string[]) => items.map((x) => `<p style="margin:0 0 8px">${esc(x)}</p>`).join("");
  const h = (t: string) => `<p style="margin:20px 0 8px;color:#ffe7ab;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase">${t}</p>`;
  const html = card(
    `Your week: ${d.range}`,
    `${table}${highlights.length ? h("Highlights") + list(highlights) : ""}${d.goals.length ? h("This month's goals") + list(d.goals.map((g) => `${g.label}: ${g.line}`)) : ""}${h("This week")}${list(ahead)}${button("Open your portal", d.link)}`,
  );
  const text = [`Your week: ${d.range}`, "", ...rows.map(([a, b, c]) => `${a}: ${b}${c ? ` (${c})` : ""}`), "", ...highlights, ...(d.goals.length ? ["", "This month's goals:", ...d.goals.map((g) => `${g.label}: ${g.line}`)] : []), "", "This week:", ...ahead, "", d.link].join("\n");
  return { subject: `Your week: ${money(d.revenue)} in, ${d.leads} new lead${d.leads === 1 ? "" : "s"}, ${d.calls.held} call${d.calls.held === 1 ? "" : "s"}`, html, text };
}

/** Gathers last week's numbers. `today` is the Eastern date. */
export async function weeklyData(today: string, origin: string): Promise<WeeklyData> {
  const w = weekRange(today);
  const day = (iso: string) => iso.slice(0, 10);
  const inWeek = (d: string) => d >= w.start && d <= w.end;
  const inPrev = (d: string) => d >= w.prevStart && d <= w.prevEnd;
  const [{ people, funnel }, { roster, money: rev }, past, outcomes, upcoming, snaps, history, settings] = await Promise.all([
    loadPeople(),
    loadRoster(),
    loadPastStrategyCalls(new Date(), 21),
    loadOutcomes().catch(() => []),
    loadUpcomingCalls(),
    postSnapshots(14).catch(() => []),
    followerHistory(9).catch(() => []),
    getSettings(),
  ]);
  const payDay = (unix: number) => todayIn("America/New_York", new Date(unix * 1000));
  const sum = (test: (d: string) => boolean) => Math.round(rev.pays.filter((p) => test(payDay(p.created))).reduce((s, p) => s + p.amount, 0) * 100) / 100;
  const newPeople = people.filter((p) => inWeek(day(p.firstSeen)));
  const sources = new Map<string, number>();
  for (const p of newPeople) {
    const name = p.ad?.ad ? `the ad “${p.ad.ad}”` : (p.firstSource ?? "Unknown");
    sources.set(name, (sources.get(name) ?? 0) + 1);
  }
  const top = [...sources.entries()].sort((a, b) => b[1] - a[1])[0];
  const weekCalls = past.filter((c) => inWeek(todayIn("America/New_York", new Date(c.start))));
  const stats = callStats(weekCalls, outcomes);
  const post = mergePosts(snaps).filter((p) => inWeek(day(p.posted_at))).sort((a, b) => (b.views ?? 0) - (a.views ?? 0))[0];
  const sorted = [...history].sort((a, b) => a.day.localeCompare(b.day));
  const monthStart = `${today.slice(0, 8)}01`;
  const goals: WeeklyData["goals"] = [];
  const goal = (label: string, value: number, target: number, isMoney = false) => {
    if (!(target > 0)) return;
    const p = pace(value, target, today);
    const f = (n: number) => (isMoney ? money(Math.round(n)) : String(Math.round(n)));
    goals.push({ label, line: `${f(value)} of ${f(target)}, ${value >= target ? "goal hit" : p.onPace ? "on pace" : `behind pace by ${f(p.expected - value)}`}` });
  };
  goal("Revenue", rev.revenue.thisMonth, Number(settings.goal_revenue), true);
  goal("New clients", roster.clients.filter((c) => c.start >= monthStart).length, Number(settings.goal_clients));
  goal("New leads", people.filter((p) => day(p.firstSeen) >= monthStart).length, Number(settings.goal_leads));
  const weekAhead = Date.now() + 7 * 86400000;
  return {
    range: `${formatDate(w.start, false)} to ${formatDate(w.end, false)}`,
    revenue: sum(inWeek),
    revenuePrev: sum(inPrev),
    leads: newPeople.length,
    leadsPrev: people.filter((p) => inPrev(day(p.firstSeen))).length,
    applications: funnel.filter((f) => isApplication(f.kind) && inWeek(day(f.created_at))).length,
    calls: { held: stats.held, showed: stats.showed, closed: stats.closed, unmarked: stats.unmarked },
    newClients: roster.clients.filter((c) => inWeek(c.start)).map((c) => c.name),
    bestSource: top ? { name: top[0], leads: top[1] } : null,
    bestPost: post ? { hook: (post.caption ?? "").trim().split("\n")[0].slice(0, 80) || "(no caption)", views: post.views ?? 0, saves: post.saves ?? 0, link: post.permalink ?? null } : null,
    followers: sorted.length > 1 ? { now: sorted[sorted.length - 1].followers, change: sorted[sorted.length - 1].followers - sorted[0].followers } : null,
    ahead: {
      calls: upcoming.calls.filter((c) => Date.parse(c.start) <= weekAhead).length,
      followUps: followUps(people, today).length,
      ending: roster.ending.map((c) => `${c.name} (${c.daysLeft} days)`),
      paymentsDue: roster.paymentsDue.map((x) => `${x.client.name} ${money(x.instalment.amount)} ${x.instalment.state === "late" ? "late since" : "due"} ${formatDate(x.instalment.due, false)}`),
    },
    goals,
    link: `${origin}/coach`,
  };
}

/** Called hourly: on Monday between 7 and 10am Eastern, sends the summary once. `force` sends a test right now. */
export async function sendWeeklyEmail(origin: string, opts: { force?: boolean; now?: Date } = {}): Promise<{ sent: boolean; reason?: string }> {
  const now = opts.now ?? new Date();
  const today = todayIn("America/New_York", now);
  const to = env.coachEmails()[0];
  if (!to) return { sent: false, reason: "no coach email" };
  if (!opts.force) {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(now);
    const hour = Number(parts.find((p) => p.type === "hour")?.value);
    if (parts.find((p) => p.type === "weekday")?.value !== "Mon" || hour < 7 || hour > 9) return { sent: false, reason: "not Monday morning" };
    if ((await getSettings()).weekly_email === "off") return { sent: false, reason: "turned off" };
    // Claim the week first, so two overlapping runs can't both send.
    const claimed = await db<{ week: string }[]>("weekly_email_log?on_conflict=week", { method: "POST", prefer: "resolution=ignore-duplicates,return=representation", body: { week: today } });
    if (claimed.length === 0) return { sent: false, reason: "already sent" };
  }
  const email = weeklyEmail(await weeklyData(today, origin));
  await sendEmail({ to, ...email, subject: opts.force ? `[TEST] ${email.subject}` : email.subject, idempotencyKey: opts.force ? undefined : `weekly-${today}` });
  return { sent: true };
}
