import { redirect } from "next/navigation";

/** Legal moved into Clients (Dec 17, 2026): agreements are sent from "Add a client" and listed there. */
export default function LegalPage() {
  redirect("/coach/roster");
}
