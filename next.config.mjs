/** @type {import('next').NextConfig} */
const nextConfig = {
  // The video funnel's unpublished parts (see lib/video-funnel.ts) are switched on for test links and on a
  // developer's computer, never on the live site (that needs videoFunnelLive in content/site.ts).
  env: {
    NEXT_PUBLIC_FUNNEL_PREVIEW: process.env.VERCEL_ENV === "preview" || !process.env.VERCEL ? "1" : "",
  },
  // Keep links from the old Emergent site working after the switch.
  async redirects() {
    return [
      { source: "/application", destination: "/apply", permanent: true },
      { source: "/vital-method-application", destination: "/apply?source=vital-method", permanent: true },
    ];
  },
};
export default nextConfig;
