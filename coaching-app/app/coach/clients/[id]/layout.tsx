import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoach } from "@/lib/auth";
import { getClient } from "@/lib/clients";
import { stageLabel } from "@/lib/client-input";
import { packageLabel, todayIn } from "@/lib/dates";
import { formatCallTime } from "@/lib/booking";
import ClientTabs from "./ClientTabs";

/** Header + tabs shared by every page of one client in the coach portal. */
export default async function ClientLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireCoach(`/coach/clients/${id}`);
  const client = await getClient(id);
  if (!client) notFound();
  return (
    <>
      <p className="small" style={{ margin: "0 0 8px" }}>
        <Link href="/coach/clients">← Clients</Link>
      </p>
      <div className="client-head">
        <div>
          <h1 className="h1" style={{ margin: 0 }}>{client.full_name}</h1>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            {packageLabel(client.start_date, client.end_date, todayIn())}
            {client.kickoff_at && Date.parse(client.kickoff_at) > Date.now() ? ` · Kickoff ${formatCallTime(client.kickoff_at, client.timezone)}` : ""}
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
          <span className={`pill pill-${client.stage}`}>{stageLabel(client.stage)}</span>
          <a className="btn btn-ghost btn-sm" href={`/coach/clients/${client.id}/view`} title="See their start page exactly as they see it (read-only)">
            👁 Client view
          </a>
        </div>
      </div>
      {client.health_flag && <p className="health-chip">⚠️ Health questions need review</p>}
      <ClientTabs id={client.id} />
      {children}
    </>
  );
}
