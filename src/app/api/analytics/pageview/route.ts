import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

const VISITOR = "quilt_visitor_v1";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const path =
    typeof body.path === "string" ? body.path.slice(0, 500) : "/unknown";

  const jar = await cookies();
  let visitorId = jar.get(VISITOR)?.value;
  if (!visitorId) {
    visitorId = randomUUID();
  }

  await prisma.pageView.create({
    data: { path, visitorId },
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
