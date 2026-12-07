import Link from "next/link";
import { requireClient } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { byCategory, coachingDay, KIND_ICON, KIND_LABEL, listResources, unlockLabel, unlocked } from "@/lib/resources";

export const metadata = { title: "Resources · Vital Fusion" };

const slug = (s: string) => `cat-${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

/** The client's library: "How your coaching works" pinned first, then Tyler's guides and videos by category. */
export default async function ResourcesPage() {
  const { client } = await requireClient("/resources");
  const today = todayIn(client.timezone);
  const day = coachingDay(client.start_date, client.end_date, today);
  const all = await listResources(true);
  const groups = byCategory(all);
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const fresh = all.filter((r) => unlocked(r, day) && Date.parse(r.created_at) > weekAgo);

  return (
    <>
      <h1 className="h1">Resources</h1>
      <p className="lead" style={{ marginBottom: 14 }}>Guides and videos I made just for my clients.</p>

      <Link href="/guide" className="task-link start-link" style={{ marginBottom: 16 }}>
        <span className="task-icon">⭐</span>
        <span className="task-text">
          <b>Start here: How your coaching works</b>
          <span className="small">Meals, weigh-ins, photos and your shopping list</span>
        </span>
        <span className="chev" aria-hidden="true">›</span>
      </Link>

      {groups.length > 1 && (
        <nav className="jump" aria-label="Categories">
          {groups.map((g) => (
            <a key={g.category} href={`#${slug(g.category)}`}>
              {g.category} <span className="muted">{g.items.length}</span>
            </a>
          ))}
        </nav>
      )}

      {fresh.length > 0 && (
        <section style={{ marginBottom: 18 }}>
          <h2 className="section-title" style={{ marginTop: 6 }}>New this week</h2>
          <div className="res-list">
            {fresh.slice(0, 3).map((r) => (
              <Link key={r.id} href={`/resources/${r.id}`} className="res-card">
                <span className="res-icon">{KIND_ICON[r.kind]}</span>
                <span className="res-text">
                  <b>{r.title}</b>
                  <span className="muted small">
                    {KIND_LABEL[r.kind]} · {r.category}
                  </span>
                </span>
                <span className="chev" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {groups.length === 0 && (
        <div className="card empty">
          <p style={{ margin: 0 }}>More guides and videos from me will show up here.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.category} id={slug(g.category)} style={{ marginBottom: 18 }}>
          <h2 className="section-title" style={{ marginTop: 6 }}>
            {g.category}
          </h2>
          <div className="res-list">
            {g.items.map((r) => {
              const open = unlocked(r, day);
              const inner = (
                <>
                  <span className="res-icon">{open ? KIND_ICON[r.kind] : "🔒"}</span>
                  <span className="res-text">
                    <b>{r.title}</b>
                    <span className="muted small">
                      {open ? KIND_LABEL[r.kind] : unlockLabel(r, day)}
                      {open && Date.parse(r.created_at) > weekAgo ? <span className="new-badge">New</span> : null}
                    </span>
                  </span>
                  {open && (
                    <span className="chev" aria-hidden="true">
                      ›
                    </span>
                  )}
                </>
              );
              return open ? (
                <Link key={r.id} href={`/resources/${r.id}`} className="res-card">
                  {inner}
                </Link>
              ) : (
                <div key={r.id} className="res-card locked">
                  {inner}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
