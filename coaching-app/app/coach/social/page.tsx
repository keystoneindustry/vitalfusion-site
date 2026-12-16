import { requireCoach } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/dates";
import { followerHistory, latestSnapshot, type SocialPost } from "@/lib/social";
import SocialTabs from "./SocialTabs";
import { LineChart, Meter, PageHead, Panel, Stat, Stats } from "../ui";

export const metadata = { title: "Social media · Vital Fusion" };

const n = (v: number | undefined | null) => (typeof v === "number" ? v.toLocaleString("en-US") : "–");

function postName(p: SocialPost, max = 70): string {
  const c = (p.caption ?? "").trim().split("\n")[0];
  return c ? (c.length > max ? `${c.slice(0, max - 2)}…` : c) : p.is_reel ? "Reel (no caption)" : "Post (no caption)";
}
function postDay(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" }).format(new Date(iso));
}
const kind = (p: SocialPost) => (p.is_reel ? "Reel" : p.kind === "carousel" ? "Carousel" : "Post");

/** Instagram numbers, refreshed once a day by a scheduled Claude task. */
export default async function SocialPage() {
  await requireCoach("/coach/social");
  const [snap, history] = await Promise.all([latestSnapshot(), followerHistory(90)]);

  if (!snap) {
    return (
      <>
        <PageHead title="Social media" />
        <Panel title="Instagram">
          <p className="c-empty">No Instagram numbers yet. They're filled in once a day, so check back tomorrow morning.</p>
        </Panel>
      </>
    );
  }

  const a = snap.account;
  const days = a.days ?? 28;
  const posts = snap.posts ?? [];
  const top = [...posts].sort((x, y) => (y.views ?? 0) - (x.views ?? 0)).slice(0, 5);
  const topViews = Math.max(1, top[0]?.views ?? 1);
  const net = (a.follows ?? 0) - (a.unfollows ?? 0);
  const first = history[0];
  const grew = first && history.length > 1 && typeof a.followers === "number" ? a.followers - first.followers : null;
  const avgViews = posts.length ? Math.round(posts.reduce((s, p) => s + (p.views ?? 0), 0) / posts.length) : 0;

  return (
    <>
      <PageHead title="Social media" sub={`Instagram @${a.username ?? "tkennyfitness"} · updated ${timeAgo(snap.fetched_at)}, refreshes every morning`}>
        <SocialTabs current="numbers" />
      </PageHead>

      <Stats>
        <Stat label="Followers" value={n(a.followers)} note={grew !== null ? `${grew >= 0 ? "+" : ""}${grew} since ${formatDate(first.day, false)}` : undefined} tone={grew === null ? undefined : grew >= 0 ? "up" : "down"} />
        <Stat label={`Views, ${days} days`} value={n(a.views)} note={`${n(avgViews)} average per post`} />
        <Stat label="Accounts reached" value={n(a.reach)} note={`${n(a.accounts_engaged)} engaged`} />
        <Stat label="Profile visits" value={n(a.profile_views)} note={`${n(a.website_clicks)} link taps`} />
      </Stats>
      <Stats>
        <Stat label={`Net followers, ${days} days`} value={`${net >= 0 ? "+" : ""}${net}`} note={`${n(a.follows)} followed · ${n(a.unfollows)} unfollowed`} tone={net >= 0 ? "up" : "down"} />
        <Stat label="Interactions" value={n(a.total_interactions)} note={`${n(a.likes)} likes · ${n(a.comments)} comments`} />
        <Stat label="Saves" value={n(a.saves)} />
        <Stat label="Shares" value={n(a.shares)} />
      </Stats>

      <div className="c-grid c-grid-32">
        <Panel title="Followers" meta={history.length > 1 ? `${formatDate(history[0].day, false)} to ${formatDate(history[history.length - 1].day, false)}` : undefined}>
          {history.length < 2 ? (
            <p className="c-empty">The growth chart starts filling in tomorrow: one point is added each day.</p>
          ) : (
            <LineChart label="Followers over time" points={history.map((h) => ({ x: formatDate(h.day, false), y: h.followers }))} />
          )}
        </Panel>
        <Panel title="Best recent posts" flush>
          {top.length === 0 ? (
            <p className="c-empty" style={{ padding: "4px 18px 12px" }}>No posts yet.</p>
          ) : (
            <div className="c-table-wrap">
              <table className="c-table">
                <tbody>
                  {top.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <a href={p.permalink} target="_blank" rel="noopener noreferrer">
                          <b>{postName(p, 44)}</b>
                        </a>
                        <small>
                          {postDay(p.posted_at)} · {kind(p)} · {n(p.saves)} saves · {n(p.shares)} shares
                        </small>
                      </td>
                      <td style={{ width: "38%" }}>
                        <Meter value={p.views ?? 0} max={topViews} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="All recent posts" count={posts.length} flush>
        <div className="c-table-wrap">
          <table className="c-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Type</th>
                <th className="num">Posted</th>
                <th className="num">Views</th>
                <th className="num">Reach</th>
                <th className="num">Likes</th>
                <th className="num">Comments</th>
                <th className="num">Shares</th>
                <th className="num">Saves</th>
                <th className="num">Avg watch</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className="c-cell-main">
                    <a href={p.permalink} target="_blank" rel="noopener noreferrer">
                      {postName(p)}
                    </a>
                  </td>
                  <td className="c-dim">{kind(p)}</td>
                  <td className="num c-dim">{postDay(p.posted_at)}</td>
                  <td className="num is-strong">{n(p.views)}</td>
                  <td className="num">{n(p.reach)}</td>
                  <td className="num">{n(p.likes)}</td>
                  <td className="num">{n(p.comments)}</td>
                  <td className="num">{n(p.shares)}</td>
                  <td className="num">{n(p.saves)}</td>
                  <td className="num">{p.avg_watch_time_ms ? `${Math.round(p.avg_watch_time_ms / 1000)}s` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
