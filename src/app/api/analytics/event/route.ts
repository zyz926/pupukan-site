import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | Record<string, unknown>
    | null;
  if (!body || typeof body.event !== "string") {
    return NextResponse.json({ ok: false, error: "BAD_PAYLOAD" }, { status: 400 });
  }

  // Reserved hook for integrating external providers (Sentry/Fundebug).
  console.info("[analytics:event]", body);
  return NextResponse.json({ ok: true });
}
