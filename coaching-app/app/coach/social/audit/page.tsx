import { requireCoach } from "@/lib/auth";
import { auditStats, mergePosts, type AuditPost, type Group } from "@/lib/content-audit";
import type { Finding, Idea } from "@/lib/content-ai";
import { isRunning, latestAudits } from "@/lib/content-audits";
import { formatDate, timeAgo } from "@/lib/dates";
import { postSnapshots } from "@/lib/social";
import { loadWatchedPosts, parseHandles, watchSummary } from "@/lib/competitors";
import { getSettings } from "@/lib/settings";
import { PageHead, Panel, Stat, Stats } from "../../ui";
import SocialTabs from "../SocialTabs";
import CopyButton from "./CopyButton";
import HandlesForm from "./HandlesForm";
import RunAudit from "./RunAudit";

export const metadata = { title: "Content audit · Vital Fusion" };
export const maxDuration = 300;

const n = (v: number | null | undefined) => (typeof v === "number" ? v.toLocaleString("en-US") : "–");

function Groups({ rows, first }: { rows: Group[]; first: string }) {
  return (
    <div className="c-table-wrap">
      <table className="c-table">
        <thead>
          <tr>
            <th>{first}</th>
            <th className="num">Posts</th>
            <th className="num">Typical views</th>
            <th className="num">Saves / 1,000</th>
            <th className="num">Shares / 1,000</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.label}>
              <td className="is-strong">{g.label}</td>
              <td className="num">{g.posts}</td>
              <td className="num is-strong">{n(g.medianViews)}</td>
              <td className="num">{g.saveRate}</td>
              <td className="num">{g.shareRate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PostRows({ posts, metric }: { posts: AuditPost[]; metric: "views" | "saves" }) {
  return (
    <div className="c-table-wrap">
      <table className="c-table">
        <tbody>
          {posts.map((p) => (
            <tr key={p.id}>
              <td>
                <a href={p.permalink} target="_blank" rel="noopener noreferrer">
                  <b>{p.hook.length > 64 ? `${p.hook.slice(0, 62)}…` : p.hook}</b>
                </a>
                <small>
                  {formatDate(p.posted_at.slice(0, 10), false)} · {p.format}
                  {p.avg_watch_time_ms ? ` · watched ${Math.round(p.avg_watch_time_ms / 1000)}s` : ""}
                  {metric === "views" ? ` · ${n(p.saves)} saves` : ` · ${n(p.views)} views`}
                </small>
              </td>
              <td className="num is-strong" style={{ whiteSpace: "nowrap" }}>
                {metric === "views" ? n(p.views) : `${p.saveRate} / 1,000`}
                <small>{metric === "views" ? `${p.multiple}× typical` : `${n(p.saves)} saves`}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Findings({ items, actionLabel }: { items: Finding[]; actionLabel: string }) {
  return (
    <ul className="c-findings">
      {items.map((f, i) => (
        <li key={i}>
          <b>{f.title}</b>
          <p>{f.evidence}</p>
          <p className="c-do">
            <span>{actionLabel}</span> {f.action}
          </p>
        </li>
      ))}
    </ul>
  );
}

function IdeaCard({ idea, i }: { idea: Idea; i: number }) {
  const all = `${idea.title}\n\nHOOK: ${idea.hook}\n\nON SCREEN: ${idea.on_screen_text}\n\n${idea.script}\n\nCAPTION: ${idea.caption}\n\nCTA: ${idea.cta}`;
  return (
    <details className="c-idea" open={i < 2}>
      <summary>
        <span className="c-idea-num">{i + 1}</span>
        <span className="c-idea-main">
          <b>{idea.hook}</b>
          <span>{idea.title}</span>
        </span>
        <span className="c-lead-tags">
          <span className="c-tag is-plain">{idea.format}</span>
          <span className={`c-tag is-plain${idea.based_on === "Trending" ? " s-contacted" : idea.based_on === "What's working" ? " is-on" : " s-new"}`}>{idea.based_on}</span>
        </span>
      </summary>
      <div className="c-idea-body">
        <div>
          <h3>{idea.format === "Carousel" ? "Slides" : "Script"}</h3>
          <p className="c-script">{idea.script}</p>
        </div>
        <div>
          <h3>{idea.format === "Carousel" ? "Cover" : "On screen, first 2 seconds"}</h3>
          <p>{idea.on_screen_text}</p>
          <h3>Caption</h3>
          <p className="c-script">{idea.caption}</p>
          <h3>Call to action</h3>
          <p>{idea.cta}</p>
          <h3>Why this one</h3>
          <p className="c-dim">{idea.why}</p>
          <CopyButton text={all} label="Copy the whole idea" />
        </div>
      </div>
    </details>
  );
}

/** Social media → Content audit: what the numbers say, what the AI makes of them, and ideas written in Tyler's voice. */
export default async function ContentAuditPage() {
  await requireCoach("/coach/social/audit");
  const [snaps, audits, settings, watchedPosts] = await Promise.all([postSnapshots(), latestAudits(3).catch(() => []), getSettings(), loadWatchedPosts().catch(() => [])]);
  const handles = parseHandles(settings.watch_handles);
  const watch = watchSummary(watchedPosts, handles, new Date());
  const stats = auditStats(mergePosts(snaps), new Date());
  const running = isRunning(audits[0]);
  const done = audits.find((a) => a.status === "done" && a.result);
  const failed = !running && audits[0]?.status !== "done" ? audits[0] : undefined;
  const r = done?.result;

  return (
    <>
      <PageHead title="Content audit" sub="What's working on your Instagram, what's trending, and ideas written in your voice.">
        <SocialTabs current="audit" />
      </PageHead>

      {stats.posts.length === 0 ? (
        <Panel title="Nothing to audit yet">
          <p className="c-empty">No posts have been saved yet. They're filled in every morning.</p>
        </Panel>
      ) : (
        <>
          <Stats>
            <Stat label="Posts looked at" value={stats.posts.length} note={`${formatDate(stats.from, false)} to ${formatDate(stats.to, false)}`} />
            <Stat label="Typical views per post" value={n(stats.medianViews)} note="The middle post, so one viral reel doesn't skew it" />
            <Stat label="Saves per 1,000 views" value={stats.saveRate} note="How useful people find it" />
            <Stat label="Shares per 1,000 views" value={stats.shareRate} note="How much they pass it on" />
          </Stats>

          <Panel
            title="What's working"
            meta={done ? `Written ${timeAgo(done.created_at)} from ${done.posts_count} posts` : undefined}
            foot={r ? undefined : "Claude reads every post's numbers, searches what's trending this week, then writes this and 8 ideas. Each run costs a few cents."}
          >
            {failed && (
              <p className="notice notice-warn" style={{ marginTop: 0 }}>
                The last run didn't finish{failed.error ? `: ${failed.error}` : "."}
              </p>
            )}
            {r && <p className="c-summary">{r.summary}</p>}
            {!r && !running && <p className="c-empty">No audit yet. Run one and it shows up here in about 2 minutes.</p>}
            {!r && running && <p className="c-empty">Reading your posts and looking up what's trending…</p>}
            <RunAudit running={running} hasAudit={Boolean(r)} />
          </Panel>

          {r && (
            <>
              <div className="c-grid c-grid-2">
                <Panel title="Do more of this">
                  <Findings items={r.working} actionLabel="Do more:" />
                </Panel>
                <Panel title="Not working">
                  <Findings items={r.not_working} actionLabel="Change:" />
                </Panel>
              </div>
              <div className="c-grid c-grid-2">
                <Panel title="Trending right now" foot={r.searched ? undefined : "The web search wasn't available on this run, so there are no trends. Run it again later."}>
                  {r.trends.length > 0 && (
                    <ul className="c-findings">
                      {r.trends.map((t, i) => (
                        <li key={i}>
                          <b>{t.trend}</b>
                          <p className="c-do">
                            <span>Use it:</span> {t.how_to_use}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  {r.sources.length > 0 && (
                    <details className="c-sources">
                      <summary>{r.sources.length === 1 ? "1 page" : `${r.sources.length} pages`} read for this</summary>
                      <ul>
                        {r.sources.map((s) => (
                          <li key={s.url}>
                            <a href={s.url} target="_blank" rel="noopener noreferrer">
                              {s.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </Panel>
                <Panel title="What your ideal client needs to hear">
                  <Findings items={r.client_needs} actionLabel="Your angle:" />
                </Panel>
              </div>

              <Panel title="Ideas in your voice" count={r.ideas.length} flush foot="Drafts to make your own. Check any fact or number before you post it.">
                {r.ideas.map((idea, i) => (
                  <IdeaCard key={i} idea={idea} i={i} />
                ))}
              </Panel>
            </>
          )}

          <h2 className="c-section-title">Coaches you watch</h2>
          <div className="c-grid c-grid-23">
            <Panel title="Who to watch" foot="Their public posts are pulled every Monday morning and fed into your audit as a second source of ideas.">
              <HandlesForm initial={handles.map((h) => `@${h}`).join("\n")} />
            </Panel>
            <Panel title="What's working for them" meta={watch.lastFetched ? `Updated ${timeAgo(watch.lastFetched)}` : undefined} flush foot={watch.top.length ? "Each post is compared with that coach's own typical views, so a breakout from a small account ranks above an ordinary post from a big one." : undefined}>
              {handles.length === 0 ? (
                <p className="c-empty" style={{ padding: "4px 18px 12px" }}>Add a few accounts and their standout posts show up here.</p>
              ) : watch.top.length === 0 ? (
                <p className="c-empty" style={{ padding: "4px 18px 12px" }}>Nothing pulled yet for these accounts. The first pull happens Monday morning.</p>
              ) : (
                <div className="c-table-wrap">
                  <table className="c-table">
                    <tbody>
                      {watch.top.map((p) => (
                        <tr key={p.post_id}>
                          <td>
                            {p.permalink ? (
                              <a href={p.permalink} target="_blank" rel="noopener noreferrer">
                                <b>{p.hook.length > 70 ? `${p.hook.slice(0, 68)}…` : p.hook}</b>
                              </a>
                            ) : (
                              <b>{p.hook}</b>
                            )}
                            <small>
                              @{p.handle} · {p.posted_at ? formatDate(p.posted_at.slice(0, 10), false) : ""} · {n(p.likes)} likes · {n(p.comments)} comments
                            </small>
                          </td>
                          <td className="num is-strong" style={{ whiteSpace: "nowrap" }}>
                            {n(p.views)}
                            <small>{p.multiple ? `${p.multiple}× their typical` : "views"}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>

          <h2 className="c-section-title">The numbers behind it</h2>
          <div className="c-grid c-grid-2">
            <Panel title="Most viewed" flush>
              <PostRows posts={stats.top} metric="views" />
            </Panel>
            <Panel title="Most saved for their size" flush foot="Saves per 1,000 views. These are the posts people found most useful, whatever their reach.">
              <PostRows posts={stats.mostSaved} metric="saves" />
            </Panel>
          </div>
          <div className="c-grid c-grid-2">
            <Panel title="By format" flush>
              <Groups rows={stats.byFormat} first="Format" />
            </Panel>
            <Panel title="Comment-keyword posts" flush foot="Posts that say “Comment BLUEPRINT” (or PLAN, MACROS, LIST) against everything else.">
              <Groups rows={stats.byCta} first="Type" />
            </Panel>
          </div>
          <div className="c-grid c-grid-2">
            <Panel title="Does holding attention pay off?" flush foot="Reels grouped by how long people watched on average.">
              <Groups rows={stats.byLength} first="Reels" />
            </Panel>
            {stats.bottom.length > 0 && (
              <Panel title="Least viewed" flush>
                <PostRows posts={stats.bottom} metric="views" />
              </Panel>
            )}
          </div>
        </>
      )}
    </>
  );
}
