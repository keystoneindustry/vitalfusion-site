/** Old client tracking screens. Clients track in Trainerize now (lib/mode.ts), so these go to the start page. */
const RETIRED = ["calendar", "train", "nutrition", "food", "meals", "check-ins", "progress", "wins", "why", "plan", "learn"];

/** Coach screens for the same tracking features: also retired. */
const RETIRED_COACH = ["check-ins", "habits", "exercises", "forms"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The service worker must never be cached, so app updates reach phones quickly.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      ...RETIRED.flatMap((p) => [
        { source: `/${p}`, destination: "/", permanent: false },
        { source: `/${p}/:path*`, destination: "/", permanent: false },
      ]),
      // The whole Coaching app section is off the coach side (Dec 7, 2026): clients use Trainerize + Commas.
      ...[...RETIRED_COACH, "app", "clients", "resources", "settings"].flatMap((p) => [
        { source: `/coach/${p}`, destination: "/coach", permanent: false },
        { source: `/coach/${p}/:path*`, destination: "/coach", permanent: false },
      ]),
      // Onboarding screens that became part of the start page.
      { source: "/onboarding/welcome", destination: "/", permanent: false },
      { source: "/onboarding/install", destination: "/install", permanent: false },
      { source: "/onboarding/how-it-works", destination: "/guide", permanent: false },
    ];
  },
};
export default nextConfig;
