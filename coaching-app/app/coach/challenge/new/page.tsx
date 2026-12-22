import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { nextStart } from "@/lib/challenge";
import { loadChallengeSettings } from "@/lib/challenge-data";
import { loadPeople } from "@/lib/crm";
import { todayIn } from "@/lib/dates";
import { driveConfigured } from "@/lib/drive";
import NewClientForm from "../../roster/new/NewClientForm";
import { PageHead } from "../../ui";

export const metadata = { title: "Send challenge forms · Vital Fusion" };

/** Send the challenge forms: the same two steps as adding a client, with the 90 days and prices already filled in. */
export default async function NewChallengePage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  await requireCoach("/coach/challenge");
  const today = todayIn();
  const key = String((await searchParams).lead ?? "").trim().toLowerCase();
  const [settings, lead] = await Promise.all([loadChallengeSettings(), key ? loadPeople().then(({ people }) => people.find((p) => p.key === key) ?? null) : null]);
  return (
    <>
      <PageHead kicker="90 Day Challenge" title="Send forms" sub="They get one link with the health questions (PAR-Q) and the agreement, and sign both on their phone.">
        <Link href="/coach/challenge" className="btn btn-ghost btn-sm">
          Back
        </Link>
      </PageHead>
      <NewClientForm today={today} drive={driveConfigured()} challenge={{ start: nextStart(today), price: settings.price, planTotal: settings.planTotal, planPayments: settings.planPayments }} prefill={lead ? { name: lead.name, email: lead.email ?? "", phone: lead.phone ?? "" } : undefined} />
    </>
  );
}
