import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { ADMIN_LOGIN_PATH } from "@/lib/admin-path";
import { verifyWechatLoginToken } from "@/lib/wechat-login-token";
import {
  clearLoginFailures,
  isLoginBlocked,
  markLoginFailure,
} from "@/lib/auth-rate-limit";

/** Stable JWT encryption; must match across restarts. Prefer AUTH_SECRET in .env. */
function resolveAuthSecret() {
  return (
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    (process.env.NODE_ENV !== "production"
      ? "development-only-auth-secret-min-32-chars!!"
      : undefined)
  );
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret: resolveAuthSecret(),
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: ADMIN_LOGIN_PATH },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        account: { label: "账号", type: "text" },
        password: { label: "密码", type: "password" },
      },
      async authorize(credentials, req) {
        const c = credentials as {
          account?: unknown;
          email?: unknown;
          password?: unknown;
          loginIntent?: unknown;
        };
        const account = String(c.account ?? c.email ?? "").trim();
        const password = String(c.password ?? "").trim();
        const loginIntent = String(c.loginIntent ?? "site").trim().toLowerCase();
        if (!account || !password) return null;
        const ip =
          req?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          req?.headers?.get("x-real-ip") ||
          "unknown";
        const loginKey = `${ip}:${account.toLowerCase()}`;
        if (await isLoginBlocked(loginKey)) return null;

        const user = await prisma.user.findUnique({
          where: { email: account },
        });
        const role = user?.role?.toUpperCase() ?? "CUSTOMER";
        const requiresAdmin = loginIntent === "admin";
        if (!user || (requiresAdmin && role !== "ADMIN")) {
          await markLoginFailure(loginKey);
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          await markLoginFailure(loginKey);
          return null;
        }
        await clearLoginFailures(loginKey);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role,
        };
      },
    }),
    Credentials({
      id: "wechat-token",
      name: "WeChat OAuth login",
      credentials: {
        token: { label: "token", type: "text" },
      },
      async authorize(credentials) {
        const token = String(credentials?.token ?? "").trim();
        if (!token) return null;
        const v = verifyWechatLoginToken(token);
        if (!v) return null;
        const user = await prisma.user.findUnique({
          where: { id: v.userId },
        });
        if (!user?.wechatOpenid?.trim()) return null;
        const role = user.role?.toUpperCase() ?? "CUSTOMER";
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role: string }).role;
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as string) ?? "CUSTOMER";
      }
      return session;
    },
  },
});
