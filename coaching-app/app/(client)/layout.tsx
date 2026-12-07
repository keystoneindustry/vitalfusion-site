import Link from "next/link";
import TabBar from "./TabBar";
import TimezoneSync from "@/app/components/TimezoneSync";
import ViewAsBanner from "@/app/components/ViewAsBanner";
import { listResources } from "@/lib/resources";

/** Shell for every client screen: logo bar on top, tabs along the bottom. */
export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  // The Resources tab only shows while Tyler has at least one guide switched on.
  const hasResources = (await listResources(true).catch(() => [])).length > 0;
  return (
    <div className="app">
      <ViewAsBanner />
      <header className="topbar">
        <Link href="/" className="home-brand" aria-label="Home">
          <img src="/icons/logo.png" alt="" />
          <span className="brand">Vital Fusion Coaching</span>
        </Link>
      </header>
      <main className="page" style={{ paddingTop: 8 }}>
        {children}
      </main>
      <TabBar resources={hasResources} />
      <TimezoneSync />
    </div>
  );
}
