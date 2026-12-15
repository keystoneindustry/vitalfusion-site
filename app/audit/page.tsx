import type { Metadata } from "next";
import { sourceLabel } from "@/lib/application";
import PhysiqueAudit from "./PhysiqueAudit";

// Hidden page: only reachable by link (for example /audit?source=instagram).
// Not in the menu, and search engines are told not to list it.
export const metadata: Metadata = {
  title: "The Physique Audit | Vital Fusion Coaching",
  description: "Find the #1 thing holding your physique back. 13 quick questions, your score out of 100 and what to fix this week.",
  robots: { index: false, follow: false },
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  // ?source=instagram → "Instagram". No source → "Physique Audit".
  return <PhysiqueAudit source={tag ? sourceLabel(tag) : "Physique Audit"} />;
}
