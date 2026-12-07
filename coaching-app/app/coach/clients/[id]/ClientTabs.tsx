"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Tabs across the top of a client's pages in the coach portal. */
export default function ClientTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/coach/clients/${id}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/details`, label: "Details" },
  ];
  return (
    <nav className="client-tabs client-tabs-2" aria-label="Client sections">
      {tabs.map((t) => {
        const active = t.href === base ? pathname === base : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
