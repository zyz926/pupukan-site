const DEFAULT_ADMIN_PATH = "/admin";

function normalizePath(input: string | undefined) {
  const raw = (input ?? "").trim();
  if (!raw) return DEFAULT_ADMIN_PATH;
  const withLeadingSlash = raw.startsWith("/") ? raw : `/${raw}`;
  const withoutTrailingSlash =
    withLeadingSlash.length > 1 && withLeadingSlash.endsWith("/")
      ? withLeadingSlash.slice(0, -1)
      : withLeadingSlash;
  return withoutTrailingSlash || DEFAULT_ADMIN_PATH;
}

export const ADMIN_PATH = normalizePath(process.env.ADMIN_PATH);
export const ADMIN_LOGIN_PATH = `${ADMIN_PATH}/login`;

export function isAdminPath(pathname: string) {
  return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
}
