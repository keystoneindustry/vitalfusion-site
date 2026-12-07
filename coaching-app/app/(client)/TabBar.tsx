"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import SignOutButton from "@/app/components/SignOutButton";
import { useTyping } from "@/app/components/useTyping";
import { useBottomBarFix } from "@/app/components/useBottomBarFix";

const TABS = [
  { href: "/", label: "Home", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { href: "/check-in", label: "Check-ins", icon: "M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" },
  { href: "/assistant", label: "Food AI", icon: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" },
  { href: "/guide", label: "How it works", icon: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 21H20M8 8h8M8 12h6" },
];

/** Extra screens behind the ☰ tab. Tracking (workouts, meals, weigh-ins, check-ins) happens in Trainerize. */
const MORE_GROUPS: { label: string; items: { href: string; label: string; emoji: string; hint?: string; external?: boolean }[] }[] = [
  {
    label: "Account",
    items: [
      { href: "/resources", label: "Resources", emoji: "📚", hint: "Guides and videos" },
      { href: "/agreement", label: "My coaching agreement", emoji: "📄", hint: "Your signed copy (PDF)", external: true },
      { href: "/settings", label: "Settings", emoji: "⚙️" },
      { href: "/install", label: "Add to home screen", emoji: "📲" },
    ],
  },
];
const MORE = MORE_GROUPS.flatMap((g) => g.items);

/** The bottom tab bar of the client app: four tabs plus a ☰ menu that slides up. */
export default function TabBar({ resources = true }: { resources?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Hide the bar while typing so it doesn't float above the phone keyboard.
  const typing = useTyping();
  useBottomBarFix();
  // Hide "Add to home screen" once they're using the installed app.
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
  }, []);
  const inMore = MORE.some((m) => pathname.startsWith(m.href));

  // Close the menu when the page changes or Escape is pressed.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-label="More" onClick={(e: { stopPropagation: () => void }) => e.stopPropagation()}>
            <ul>
              {MORE_GROUPS.map((g) => [
                <li key={g.label} className="sheet-label" aria-hidden="true">
                  {g.label}
                </li>,
                ...g.items
                  .filter((m) => !(m.href === "/install" && installed) && !(m.href === "/resources" && !resources))
                  .map((m) => (
                    <li key={m.href}>
                      {m.external ? (
                        <a href={m.href} target="_blank" rel="noopener noreferrer">
                          <span aria-hidden="true">{m.emoji}</span>
                          <span className="sheet-text">
                            {m.label}
                            {m.hint && <small>{m.hint}</small>}
                          </span>
                        </a>
                      ) : (
                        <Link href={m.href} aria-current={pathname.startsWith(m.href) ? "page" : undefined}>
                          <span aria-hidden="true">{m.emoji}</span>
                          <span className="sheet-text">
                            {m.label}
                            {m.hint && <small>{m.hint}</small>}
                          </span>
                        </Link>
                      )}
                    </li>
                  )),
              ])}
              <li>
                <SignOutButton className="" icon="👋" />
              </li>
            </ul>
          </div>
        </div>
      )}
      <nav className={`tabbar${typing ? " tabbar-hidden" : ""}`} aria-label="Main">
        <ul>
          {TABS.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            return (
              <li key={tab.href}>
                <Link href={tab.href} aria-current={active && !open ? "page" : undefined}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={tab.icon} />
                  </svg>
                  {tab.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              className="tab-more"
              data-tour="more"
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
