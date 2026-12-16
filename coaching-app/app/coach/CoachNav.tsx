"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS, sectionOf } from "./sections";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Computer: the sidebar. `badges` puts a small count next to a section (e.g. leads to follow up). */
export default function Sidebar({ badges = {} }: { badges?: Record<string, number> }) {
  const section = sectionOf(usePathname());
  return (
    <aside className="c-side">
      <Link href="/coach" className="c-brand">
        <img src="/icons/logo.png" alt="" />
        <span>
          Vital Fusion
          <small>Coach portal</small>
        </span>
      </Link>
      <nav aria-label="Coach menu" className="c-nav">
        {SECTIONS.map((s) => (
          <Link key={s.id} href={s.href} aria-current={section === s.id ? "page" : undefined}>
            <Icon d={s.icon} />
            {s.label}
            {badges[s.id] ? <span className="c-nav-badge">{badges[s.id]}</span> : null}
          </Link>
        ))}
      </nav>
      <div className="c-side-foot">
        <a href="https://vitalfusioncoaching.com" target="_blank" rel="noopener noreferrer">
          <Icon d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          Open website
        </a>
        <form action="/auth/logout" method="post">
          <button type="submit">
            <Icon d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
