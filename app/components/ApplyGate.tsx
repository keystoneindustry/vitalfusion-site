"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Homepage intro: shows one button first, and opens the application in the same spot when it's tapped.
// It opens by itself when someone comes back to finish (a "finish your application" email link, or answers
// already started in this tab), and when any "#apply" button further down the page is tapped.
export default function ApplyGate({ button, note, children }: { button: string; note: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = (scroll: boolean) => {
      setOpen(true);
      if (scroll) setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    };
    let started = false;
    try {
      started = !!sessionStorage.getItem("vf-apply-progress");
    } catch {}
    if (started || new URLSearchParams(location.search).has("resume")) show(false);
    if (location.hash === "#apply") show(true);

    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.('a[href="#apply"]');
      if (!link) return;
      e.preventDefault();
      show(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <div className="hero-form" id="apply" ref={ref}>
      {open ? (
        <div className="gate-open">{children}</div>
      ) : (
        <div className="gate-intro">
          <button type="button" className="btn-cta" onClick={() => setOpen(true)}>
            {button} <span aria-hidden>→</span>
          </button>
          <p className="gate-note">{note}</p>
        </div>
      )}
    </div>
  );
}
