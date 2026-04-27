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

export const PUBLIC_ADMIN_PATH = normalizePath(
  process.env.NEXT_PUBLIC_ADMIN_PATH,
);
export const PUBLIC_ADMIN_LOGIN_PATH = `${PUBLIC_ADMIN_PATH}/login`;
