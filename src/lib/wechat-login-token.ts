import crypto from "crypto";

const TTL_MS = 120_000;

function resolveSecret() {
  return (
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    (process.env.NODE_ENV !== "production"
      ? "development-only-auth-secret-min-32-chars!!"
      : "")
  );
}

/** 短时一次性登录令牌（仅用于 OAuth 回调 → 前台建立 Session） */
export function signWechatLoginToken(userId: string): string {
  const exp = Date.now() + TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ userId, exp }),
    "utf8",
  ).toString("base64url");
  const secret = resolveSecret();
  if (!secret) {
    throw new Error("缺少 AUTH_SECRET / NEXTAUTH_SECRET，无法签发微信登录令牌");
  }
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyWechatLoginToken(token: string): { userId: string } | null {
  const secret = resolveSecret();
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  try {
    const raw = Buffer.from(payload, "base64url").toString("utf8");
    const data = JSON.parse(raw) as { userId?: string; exp?: number };
    if (!data.userId || typeof data.exp !== "number") return null;
    if (Date.now() > data.exp) return null;
    return { userId: data.userId };
  } catch {
    return null;
  }
}
