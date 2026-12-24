import type { Metadata } from "next";
import { sourceLabel } from "@/lib/application";
import ApplyForm from "../../apply/ApplyForm";

// The video funnel's own application (the video page's buttons lead here). Same questions as everywhere else;
// the difference is what happens after sending: these applicants go on to book their strategy call.
// Hidden: not in the menu, not listed in search engines.
export const metadata: Metadata = {
  title: "Apply for Coaching | Vital Fusion Coaching",
  robots: { index: false, follow: false },
};

export default async function FunnelApplyPage({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  return <ApplyForm source={sourceLabel(tag || "coaching-program")} funnel adPixel />;
}
