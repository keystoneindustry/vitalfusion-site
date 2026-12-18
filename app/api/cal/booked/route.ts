import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { sendResendEvent } from "@/lib/resend-events";

export const runtime = "nodejs";

// Cal.com calls this address every time a booking is made (Cal.com → Settings → Developer → Webhooks,
// trigger "Booking created", address https://vitalfusioncoaching.com/api/cal/booked?key=<CAL_WEBHOOK_TOKEN>).
// It stops the "book your call" reminder emails for whoever booked, however they got to the calendar.
function keyOk(given: string): boolean {
  const want = process.env.CAL_WEBHOOK_TOKEN || "";
  if (!want || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}

export async function POST(req: Request) {
  if (!keyOk(new URL(req.url).searchParams.get("key") || "")) return NextResponse.json({ ok: false }, { status: 401 });
  let body: { triggerEvent?: unknown; payload?: { attendees?: unknown } } = {};
  try {
    body = await req.json();
  } catch {}
  // Cal.com's "ping test" and other events are accepted and ignored.
  if (body.triggerEvent !== "BOOKING_CREATED") return NextResponse.json({ ok: true, ignored: true });
  const attendees = Array.isArray(body.payload?.attendees) ? (body.payload!.attendees as { email?: unknown }[]) : [];
  const emails = [...new Set(attendees.map((a) => (typeof a?.email === "string" ? a.email.trim().toLowerCase() : "")))]
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254)
    .slice(0, 5);
  await Promise.all(
    emails.map((e) => sendResendEvent("strategy_call.booked", e).catch((err) => console.error("Call booked event failed:", err))),
  );
  return NextResponse.json({ ok: true, stopped: emails.length });
}
