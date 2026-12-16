import Link from "next/link";
import CoachTabBar from "./CoachTabBar";
import Sidebar from "./CoachNav";
import { navBadges } from "./badges";
import "./coach.css";

/**
 * Shell for Tyler's home base: Home, Business, Ads, CRM, Social media, Legal, Lead magnets.
 * A computer gets a sidebar; a phone gets a slim top strip and the bottom tab bar. Styles: coach.css.
 */
export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const badges = await navBadges();
  return (
    <div className="coach-shell">
      <Sidebar badges={badges} />
      <div>
        <header className="c-top">
          <Link href="/coach">
            <img src="/icons/logo.png" alt="" />
            <span>Vital Fusion</span>
          </Link>
        </header>
        <main className="c-page">{children}</main>
      </div>
      <CoachTabBar />
    </div>
  );
}
