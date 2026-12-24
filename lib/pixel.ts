// Meta Pixel for the ad landing pages only: /challenge, /coachingprogram and /coachingprogram/apply. It tells Meta that
// someone opened the page and that a sign-up or application was sent, so the ads can find people likely to do the same.
// It never gets names, contact details or answers. The Privacy Policy (content/legal.ts) lists these pages: change both together.
export const META_PIXEL_ID = "1156864137107076";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[][]; loaded: boolean; version: string; push: unknown; disablePushState?: boolean };
type PixelWindow = Window & { fbq?: Fbq; _fbq?: Fbq };

/** Only on the real site, and not for visitors whose browser sends the "don't share my data" signal. */
export function pixelAllowed(host: string, optOut: boolean): boolean {
  return !optOut && /^(www\.)?vitalfusioncoaching\.com$/.test(host);
}

export function loadPixel() {
  const w = window as PixelWindow;
  const optOut = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  if (w.fbq || !pixelAllowed(location.hostname, optOut)) return;
  const fbq = ((...args: unknown[]) => { if (fbq.callMethod) fbq.callMethod(...args); else fbq.queue.push(args); }) as Fbq;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.push = fbq;
  fbq.disablePushState = true; // no page views from other pages
  w.fbq = fbq;
  w._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  fbq("set", "autoConfig", false, META_PIXEL_ID); // don't collect button taps or form fields by itself
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
}

/** Sends a pixel event and waits a moment, so it gets out before the page changes. */
function send(event: string, name: string): Promise<void> {
  const fbq = (window as PixelWindow).fbq;
  if (!fbq) return Promise.resolve();
  fbq("track", event, { content_name: name });
  return new Promise((r) => setTimeout(r, 400));
}

/** A challenge sign-up was sent. */
export const trackLead = () => send("Lead", "90-Day Challenge");

/** A coaching application was sent from the video page. */
export const trackApplication = () => send("SubmitApplication", "1:1 Coaching");
