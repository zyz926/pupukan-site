import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

const VISITOR = "quilt_visitor_v1";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const patternId =
    typeof body.patternId === "string" ? body.patternId.slice(0, 80) : "";
  const type =
    typeof body.type === "string" ? body.type.slice(0, 40) : "SELECT";

  if (!patternId) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const jar = await cookies();
  let visitorId = jar.get(VISITOR)?.value;
  if (!visitorId) {
    visitorId = randomUUID();
  }

  await prisma.patternEvent.create({
    data: { patternId, type, visitorId },
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(VISITOR, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return res;
}
