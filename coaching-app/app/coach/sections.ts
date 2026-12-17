/**
 * The coach portal's sections. Shared by the sidebar (computer) and the bottom bar (phone).
 * `icon` is an SVG path drawn on a 24 × 24 grid with a 1.8 stroke.
 */
export const SECTIONS = [
  { id: "home", href: "/coach", label: "Home", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { id: "business", href: "/coach/business", label: "Business", icon: "M4 20V10M10 20V4M16 20v-7M21 20H3" },
  { id: "ads", href: "/coach/ads", label: "Ads", icon: "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" },
  { id: "crm", href: "/coach/crm", label: "CRM", icon: "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.2a3.5 3.5 0 0 1 0 6.6" },
  { id: "clients", href: "/coach/roster", label: "Clients", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16.5 7.5l1.3 1.3 2.7-2.8" },
  { id: "social", href: "/coach/social", label: "Social media", icon: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.4 6.6h.01" },
  { id: "legal", href: "/coach/legal", label: "Legal", icon: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4" },
  { id: "magnets", href: "/coach/magnets", label: "Lead magnets", icon: "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l8 6 8-6" },
] as const;

export function sectionOf(pathname: string): string {
  if (pathname === "/coach") return "home";
  const s = SECTIONS.find((x) => x.href !== "/coach" && (pathname === x.href || pathname.startsWith(`${x.href}/`)));
  return s?.id ?? "home";
}
