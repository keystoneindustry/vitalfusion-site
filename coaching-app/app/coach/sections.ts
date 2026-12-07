/**
 * The coach portal's sections (top tabs). Shared by the top menu and the phone tab bar.
 * The Coaching app section was removed from the menus on Dec 7, 2026 (clients use Trainerize + Commas);
 * its pages redirect to Home in next.config.mjs. COACHING_PAGES is kept for the dormant sub-menu.
 */
export const COACHING_PATHS = ["/coach/app", "/coach/clients", "/coach/resources", "/coach/settings"];

export const SECTIONS = [
  { id: "home", href: "/coach", label: "Home" },
  { id: "business", href: "/coach/business", label: "Business" },
  { id: "ads", href: "/coach/ads", label: "Ads" },
  { id: "crm", href: "/coach/crm", label: "CRM" },
  { id: "social", href: "/coach/social", label: "Social media" },
  { id: "legal", href: "/coach/legal", label: "Legal" },
  { id: "magnets", href: "/coach/magnets", label: "Lead magnets" },
] as const;

export const COACHING_PAGES = [
  { href: "/coach/app", label: "Overview" },
  { href: "/coach/clients", label: "Clients" },
  { href: "/coach/resources", label: "Resources" },
  { href: "/coach/settings", label: "Settings" },
];

export function sectionOf(pathname: string): string {
  if (pathname === "/coach") return "home";
  if (COACHING_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return "coaching";
  const s = SECTIONS.find((x) => x.href !== "/coach" && (pathname === x.href || pathname.startsWith(`${x.href}/`)));
  return s?.id ?? "home";
}
