"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

// The Cal.com calendar, shown right on the page. Their name and email (from the application they just
// sent) are filled in for them. When they book, they go on to /call-booked.
export const BOOK_KEY = "vf-book";

export default function BookCall() {
  const { calLink } = site.bookCall;
  const started = useRef(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let who: { name?: string; email?: string } = {};
    try {
      who = JSON.parse(sessionStorage.getItem(BOOK_KEY) || "{}") || {};
    } catch {}

    // Cal.com's own embed loader (from their "embed" instructions).
    const w = window as any;
    (function (C: any, A: string, L: string) {
      const p = function (a: any, ar: any) { a.q.push(ar); };
      const d = C.document;
      C.Cal = C.Cal || function (...args: any[]) {
        const cal = C.Cal;
        const ar = args;
        if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; }
        if (ar[0] === L) {
          const api: any = function (...a2: any[]) { p(api, a2); };
          const namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); }
          else p(cal, ar);
          return;
        }
        p(cal, ar);
      };
    })(w, "https://app.cal.com/embed/embed.js", "init");

    w.Cal("init", "strategy", { origin: "https://app.cal.com" });
    const cal = w.Cal.ns.strategy;
    cal("inline", {
      elementOrSelector: "#cal-embed",
      calLink,
      config: { layout: "month_view", theme: "dark", ...(who.name ? { name: who.name } : {}), ...(who.email ? { email: who.email } : {}) },
    });
    cal("ui", { theme: "dark", hideEventTypeDetails: true, layout: "month_view", cssVarsPerTheme: { dark: { "cal-brand": "#8fbddf" }, light: { "cal-brand": "#5a8bb3" } } });
    const booked = () => {
      try { sessionStorage.removeItem(BOOK_KEY); } catch {}
      // Stops their "book your call" reminder emails (Cal.com also tells the site, as a backup).
      if (who.email) {
        try {
          void fetch("/api/call-booked", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: who.email }), keepalive: true });
        } catch {}
      }
      window.location.assign("/call-booked");
    };
    cal("on", { action: "bookingSuccessfulV2", callback: booked });
    cal("on", { action: "bookingSuccessful", callback: booked });
    // Only offer the plain link if the calendar never showed up.
    const t = setTimeout(() => setSlow(!document.querySelector("#cal-embed iframe")), 7000);
    return () => clearTimeout(t);
  }, [calLink]);

  return (
    <div className="book-cal">
      <div id="cal-embed" />
      <p className={`book-fallback ${slow ? "show" : ""}`}>
        Calendar not showing? <a href={`https://cal.com/${calLink}`} target="_blank" rel="noopener noreferrer">Open it in a new tab →</a>
      </p>
    </div>
  );
}
