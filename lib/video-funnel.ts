import { site } from "../content/site";

/**
 * Is the video funnel's booking part switched on? That is: after the /apply application they go on to /book
 * and /call-booked, and the funnel pages get the bare header. On the live site this is only true once
 * `videoFunnelLive` in content/site.ts is set to true ("publish the video funnel"). Test links always have it on.
 */
export const videoFunnelOn: boolean = site.videoFunnelLive || process.env.NEXT_PUBLIC_FUNNEL_PREVIEW === "1";
