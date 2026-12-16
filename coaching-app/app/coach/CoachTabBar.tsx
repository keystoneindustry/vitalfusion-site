"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import SignOutButton from "@/app/components/SignOutButton";
import { useTyping } from "@/app/components/useTyping";
import { useBottomBarFix } from "@/app/components/useBottomBarFix";

import { SECTIONS, sectionOf } from "./sections";

/** Phone: the first four sections sit in the bar, the rest are behind "More". */
const TABS = SECTIONS.slice(0, 4);
const MORE = SECTIONS.slice(4);

/** Bottom tab bar for the coach side on phones (a computer shows the sidebar instead). */
export default function CoachTabBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Hide the bar while typing so it doesn't float above the phone keyboard.
  const typing = useTyping();
  useBottomBarFix();
  const section = sectionOf(pathname);
  const inMore = MORE.some((m) => m.id === section);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (id: string) => !inMore && section === id;

  return (
    <>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-label="More" onClick={(e: { stopPropagation: () => void }) => e.stopPropagation()}>
            <ul>
              {MORE.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} aria-current={section === m.id ? "page" : undefined}>
                    <span aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d={m.icon} />
                      </svg>
                    </span>
                    {m.label}
                  </Link>
                </li>
              ))}
              <li>
                <SignOutButton className="" icon="👋" />
              </li>
            </ul>
          </div>
        </div>
      )}
      <nav className={`tabbar coach-tabbar${typing ? " tabbar-hidden" : ""}`} aria-label="Coach">
        <ul>
          {TABS.map((tab) => (
            <li key={tab.href}>
              <Link href={tab.href} aria-current={isActive(tab.id) && !open ? "page" : undefined}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={tab.icon} />
                </svg>
                {tab.label === "Social media" ? "Social" : tab.label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="tab-more"
              aria-expanded={open}
              aria-current={inMore || open ? "page" : undefined}
              onClick={() => setOpen(!open)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              More
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
