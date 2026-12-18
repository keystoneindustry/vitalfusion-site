import { NextResponse } from "next/server";
import { sendResendEvent } from "@/lib/resend-events";

export const runtime = "nodejs";

// Called by the booking page (/book) the moment someone books their strategy call there.
// It only stops that person's "book your call" reminder emails.
export async function POST(req: Request) {
  let email = "";
  try {
    const body = (await req.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  await sendResendEvent("strategy_call.booked", email).catch((e) => console.error("Call booked event failed:", e));
  return NextResponse.json({ ok: true });
}
