import type { Metadata } from "next";
import { AGE_RANGES, sourceLabel } from "@/lib/application";
import ApplyForm from "./ApplyForm";

export const metadata: Metadata = {
  title: "Apply for Coaching | Vital Fusion Coaching",
  description:
    "Apply for one-on-one fitness and nutrition coaching with Vital Fusion Coaching. Take the first step towards your transformation.",
};

// Track where applicants come from: share links like
//   vitalfusioncoaching.com/apply?source=instagram
// and the email will say "Source: Instagram". No param = "Main Website".
export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string | string[]; age?: string | string[]; resume?: string | string[] }>;
}) {
  const { source, age, resume } = await searchParams;
  const tag = Array.isArray(source) ? source[0] : source;
  // ?age=35-44 pre-picks an age range. ?resume=<id> comes from the "finish your application" emails.
  const ageParam = Array.isArray(age) ? age[0] : age;
  const initialAge = (AGE_RANGES as readonly string[]).includes(ageParam ?? "") ? ageParam! : "";
  const resumeId = (Array.isArray(resume) ? resume[0] : resume) ?? "";
  // Links from the Blueprint (its PDF's apply button is /apply?source=blueprint) are part of the video funnel:
  // those applicants go on to book a call. Everyone else gets the regular "application received" ending.
  const funnel = /^blueprint/i.test(tag ?? "");
  return <ApplyForm source={sourceLabel(tag)} initialAge={initialAge} funnel={funnel} resumeId={/^[0-9a-f-]{36}$/i.test(resumeId) ? resumeId : ""} />;
}
