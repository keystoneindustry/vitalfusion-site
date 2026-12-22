"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import { videoFunnelOn } from "@/lib/video-funnel";

// The video funnel (video page → application → book a call → call booked) is kept separate from the main
// site: on these pages the header shows the logo and name only, with nothing to tap and no way to the homepage.
const FUNNEL_PATHS = ["/coachingprogram", "/book", "/call-booked"]; // /coachingprogram covers /coachingprogram/apply

// Ad landing pages: same bare header, always on.
const BARE_PATHS = ["/challenge"];

export function SiteHeader() {
  const path = usePathname() || "";
  const under = (list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));
  const funnel = under(BARE_PATHS) || (videoFunnelOn && under(FUNNEL_PATHS));
  const brand = (
    <>
      <img src={site.logo} alt="" width={34} height={34} className="logo-img" />
      <span className="logo-text">{site.brand}</span>
    </>
  );
  return (
    <header className="nav">
      <div className="nav-inner">
        {funnel ? (
          <span className="logo">{brand}</span>
        ) : (
          <>
            <Link href="/" className="logo">{brand}</Link>
            <nav className="nav-links">
              <Link href="/#about" className="hide-sm">About</Link>
              <Link href="/#apply" className="hide-sm">Apply</Link>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <p className="footer-brand">{site.brand}</p>
      {site.instagram && (
        <p>
          <a href={`https://instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer">
            Instagram @{site.instagram}
          </a>
        </p>
      )}
      <p className="footer-legal">
        <Link href="/terms">Terms of Service</Link> · <Link href="/privacy">Privacy Policy</Link>
      </p>
      <p className="muted footer-disclaimer">General fitness and nutrition information, not medical advice. Talk to your doctor before starting a new program.</p>
      <p className="muted">© {new Date().getFullYear()} {site.brand}. All rights reserved.</p>
    </footer>
  );
}
