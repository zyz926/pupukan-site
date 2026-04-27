/**
 * 规范 URL（SEO、JSON-LD 绝对地址）。优先配置 NEXT_PUBLIC_SITE_URL。
 */
export function getSiteBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "";
  if (!raw) return "";
  const withProto = raw.startsWith("http") ? raw : `https://${raw}`;
  return withProto.replace(/\/$/, "");
}

export function getSiteBaseUrlOrDefault(): string {
  const u = getSiteBaseUrl();
  if (u) return u;
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

/** 将站内路径转为绝对 URL */
export function toAbsoluteUrl(pathOrUrl: string): string {
  const base = getSiteBaseUrlOrDefault();
  const p = pathOrUrl.trim();
  if (!p) return base;
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  const path = p.startsWith("/") ? p : `/${p}`;
  return `${base}${path}`;
}
