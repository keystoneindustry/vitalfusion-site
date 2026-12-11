import type { Metadata } from "next";
import { sourceLabel } from "@/lib/application";
import BlueprintForm from "./BlueprintForm";

// Hidden page: only reachable by link (for example /blueprint?source=instagram).
// Not in the menu, and search engines are told not to list it.
export const metadata: Metadata = {
  title: "The Shredded in 90 Blueprint | Vital Fusion Coaching",
  description: "The full training, nutrition, cardio and recovery plan to get shredded in 90 days.",
  robots: { index: false, follow: false },
};

export default async function BlueprintPage({ searchParams }: { searchParams: Promise<{ source?: string | string[] }> }) {
  const { source } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  // ?source=instagram → "Instagram". No source → "Blueprint".
  return <BlueprintForm source={tag ? sourceLabel(tag) : "Blueprint"} />;
}
