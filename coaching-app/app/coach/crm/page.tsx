import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { loadPeople } from "@/lib/crm";
import { followUps, STATUSES, type Person } from "@/lib/crm-logic";
import { addDays, todayIn } from "@/lib/dates";
import { rankLeads, scoreLead } from "@/lib/lead-score";
import { PageHead, Stat, Stats } from "../ui";
import AddLead from "./AddLead";
import LeadCard from "./LeadCard";

export const metadata = { title: "CRM · Vital Fusion" };

const FILTERS = [{ value: "followup", label: "Follow up today" }, { value: "best", label: "Best leads" }, { value: "challenge", label: "90-Day Challenge" }, { value: "all", label: "Everyone" }, ...STATUSES.map((s) => ({ value: s.value as string, label: s.label as string }))];

/** Every lead from the website (applications, calculator, meal plan, grocery list, blueprint) plus ones added by hand. */
export default async function CrmPage({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  await requireCoach("/coach/crm");
  const sp = await searchParams;
  const today = todayIn();
  const { people } = await loadPeople();
  const due = followUps(people, today);
  const reasons = new Map(due.map((d) => [d.person.key, d.reason]));
  const show = FILTERS.some((f) => f.value === sp.show) ? sp.show! : due.length ? "followup" : "all";
  const query = (sp.q ?? "").trim().toLowerCase().slice(0, 80);

  const ranked = rankLeads(people, today);
  let list: Person[] = show === "followup" ? due.map((d) => d.person) : show === "best" ? ranked.map((r) => r.person) : show === "challenge" ? people.filter((p) => p.challenge) : show === "all" ? people : people.filter((p) => p.status === show);
  if (query) list = people.filter((p) => `${p.name} ${p.email ?? ""} ${p.instagram ?? ""}`.toLowerCase().includes(query));

  const weekAgo = addDays(today, -7);
  const leads = people.filter((p) => p.status !== "client" && p.status !== "not_fit");
  const count = (v: string) => (v === "followup" ? due.length : v === "best" ? ranked.filter((r) => r.score.level !== "cool").length : v === "challenge" ? people.filter((p) => p.challenge).length : v === "all" ? people.length : people.filter((p) => p.status === v).length);

  return (
    <>
      <PageHead title="CRM" sub="Everyone who applied or grabbed a freebie on your website, plus anyone you add yourself." />

      <Stats>
        <Stat label="To follow up today" value={due.length} warn={due.length > 0} href="/coach/crm?show=followup" />
        <Stat label="New this week" value={people.filter((p) => p.firstSeen.slice(0, 10) >= weekAgo).length} />
        <Stat label="Hot leads" value={ranked.filter((r) => r.score.level === "hot").length} note={`${ranked.filter((r) => r.score.level === "warm").length} warm · ${leads.length} open in total`} href="/coach/crm?show=best" />
        <Stat label="Became clients" value={people.filter((p) => p.status === "client").length} href="/coach/crm?show=client" />
      </Stats>

      <div className="c-toolbar">
        <form className="c-search" action="/coach/crm">
          <input name="q" type="search" defaultValue={sp.q ?? ""} placeholder="Search by name, email or Instagram" aria-label="Search leads" />
          <button className="btn btn-ghost btn-sm" type="submit">
            Search
          </button>
        </form>
        {query ? (
          <span className="small muted">
            {list.length} match{list.length === 1 ? "" : "es"} for “{sp.q}”. <Link href="/coach/crm">Clear search</Link>
          </span>
        ) : (
          <nav className="c-chips" aria-label="Filter leads">
            {FILTERS.map((f) => (
              <Link key={f.value} href={`/coach/crm?show=${f.value}`} aria-current={show === f.value ? "true" : undefined} scroll={false}>
                {f.label} <span>{count(f.value)}</span>
              </Link>
            ))}
          </nav>
        )}
      </div>

      {list.length === 0 ? (
        <div className="c-leads">
          <p className="c-empty" style={{ padding: "16px 18px" }}>{show === "followup" && !query ? "Nobody to follow up with today." : "Nobody here yet."}</p>
        </div>
      ) : (
        <div className="c-leads">
          <div className="c-leads-head" aria-hidden="true">
            <span>Name</span>
            <span>{show === "followup" && !query ? "Why now" : "Latest"}</span>
            <span>Source</span>
            <span>Follow up</span>
            <span>Reached out</span>
            <span>Status</span>
          </div>
          {list.slice(0, 150).map((p) => (
            <LeadCard key={`${p.key}-${p.status}-${p.followUpOn ?? ""}-${p.lastContactedAt ?? ""}`} p={p} today={today} reason={show === "followup" && !query ? reasons.get(p.key) : undefined} open={Boolean(query) && list.length === 1} score={scoreLead(p, today)} />
          ))}
        </div>
      )}
      {list.length > 150 && <p className="c-foot">Showing the newest 150. Search to find someone older.</p>}

      <div style={{ marginTop: 16, maxWidth: 560 }}>
        <AddLead />
      </div>
    </>
  );
}
