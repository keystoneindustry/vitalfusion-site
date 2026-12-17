import Link from "next/link";
import { requireCoach } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { driveConfigured } from "@/lib/drive";
import { PageHead } from "../../ui";
import NewClientForm from "./NewClientForm";

export const metadata = { title: "Add a client · Vital Fusion" };

/** Add a client in two steps: their details and terms, then a look at the agreement before it's sent. */
export default async function NewClientPage() {
  await requireCoach("/coach/roster/new");
  return (
    <>
      <PageHead kicker="Clients" title="Add a client" sub="Set their coaching term and how they're paying, check the agreement, then send it for them to sign.">
        <Link href="/coach/roster" className="btn btn-ghost btn-sm">
          Back to clients
        </Link>
      </PageHead>
      <NewClientForm today={todayIn()} drive={driveConfigured()} />
    </>
  );
}
