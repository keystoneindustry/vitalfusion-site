"use client";

import { useEffect, useState } from "react";
import { challenge as C } from "@/content/challenge";

/** Top of the confirmation page: "You're on the list, Name", Tyler's video, then the button that opens a text to him. */
export default function Confirmed({ smsTo }: { smsTo: string }) {
  const [first, setFirst] = useState("");
  useEffect(() => {
    try {
      setFirst(sessionStorage.getItem("vf-ch-name") || ""); // saved by the form just before it sends them here
    } catch {}
  }, []);
  const c = C.done;
  return (
    <section className="ch-conf">
      <div className="ch-wrap ch-narrow">
        <p className="ch-tick" aria-hidden>✓</p>
        <h1>{c.title}{first ? `, ${first}` : ""}</h1>
        <p className="ch-conf-sub">{c.watch}</p>
        <video className="ch-conf-video" src={c.video.src} poster={c.video.poster} controls playsInline preload="metadata" aria-label={c.watch} />
        <p className="ch-done-fast">{c.fast}</p>
        <a className="btn-cta" href={`sms:${smsTo}?&body=${encodeURIComponent(c.message.replace("{name}", first || "me"))}`}>{c.button}</a>
        <p className="ch-conf-note">{c.note}</p>
      </div>
    </section>
  );
}
