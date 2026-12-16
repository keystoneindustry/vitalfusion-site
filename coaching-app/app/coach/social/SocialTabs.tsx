import Link from "next/link";

/** The two pages inside Social media. */
export default function SocialTabs({ current }: { current: "numbers" | "audit" }) {
  return (
    <nav className="c-seg" aria-label="Social media pages">
      <Link href="/coach/social" aria-current={current === "numbers" ? "true" : undefined}>
        Numbers
      </Link>
      <Link href="/coach/social/audit" aria-current={current === "audit" ? "true" : undefined}>
        Content audit
      </Link>
    </nav>
  );
}
