import { getViewer } from "@/lib/auth";
import { loadPeople } from "@/lib/crm";
import { followUps } from "@/lib/crm-logic";
import { todayIn } from "@/lib/dates";
import { listLegalRequests } from "@/lib/legal";

/** Small counts shown beside sidebar items: leads to follow up today, agreements waiting for a signature (shown on Clients). Never throws. */
export async function navBadges(): Promise<Record<string, number>> {
  try {
    // The layout renders before each page's own sign-in check, so check here too: only the coach gets counts.
    const viewer = await getViewer();
    if (viewer.status !== "ok" || viewer.viewer.role !== "coach") return {};
    const [{ people }, legal] = await Promise.all([loadPeople(), listLegalRequests()]);
    return { crm: followUps(people, todayIn()).length, challenge: legal.filter((l) => l.status === "sent" && l.program === "challenge").length, clients: legal.filter((l) => l.status === "sent" && l.program !== "challenge").length };
  } catch {
    return {};
  }
}
