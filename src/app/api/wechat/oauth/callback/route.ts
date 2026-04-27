import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getWechatAppSecret } from "@/lib/wechat-pay/config";
import { signWechatLoginToken } from "@/lib/wechat-login-token";
import {
  exchangeWechatOAuthCode,
  fetchWechatSnsUserInfo,
  getWechatOAuthBaseUrl,
  sanitizeOAuthNext,
} from "@/lib/wechat-mp/oauth";

const STATE_COOKIE = "wechat_oauth_state";
const NEXT_COOKIE = "wechat_oauth_next";

export async function GET(req: Request) {
  let base: string;
  try {
    base = getWechatOAuthBaseUrl();
  } catch {
    return NextResponse.json(
      { error: "请配置 NEXTAUTH_URL（或 AUTH_URL）作为站点根地址" },
      { status: 500 },
    );
  }

  const clearOauthCookies = (res: NextResponse) => {
    res.cookies.delete(STATE_COOKIE);
    res.cookies.delete(NEXT_COOKIE);
    return res;
  };

  const fail = (msg: string) =>
    clearOauthCookies(
      NextResponse.redirect(
        `${base}/login?wechat_err=${encodeURIComponent(msg)}`,
      ),
    );

  const session = await auth();

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim() ?? "";
  const state = searchParams.get("state")?.trim() ?? "";
  const err = searchParams.get("error")?.trim();

  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  const nextRaw = jar.get(NEXT_COOKIE)?.value;
  const next = sanitizeOAuthNext(nextRaw);

  if (err) {
    return fail(`授权被拒绝：${err}`);
  }
  if (!code || !state || !expected || state !== expected) {
    return fail("授权状态无效或已过期，请重试");
  }

  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  if (!appId || !secret) {
    return fail("服务号未配置完整");
  }

  try {
    const token = await exchangeWechatOAuthCode({
      appId,
      appSecret: secret,
      code,
    });
    const openid = token.openid;

    let nickname: string | null = null;
    let headimgurl: string | null = null;
    try {
      const profile = await fetchWechatSnsUserInfo({
        accessToken: token.accessToken,
        openid,
      });
      nickname = profile.nickname;
      headimgurl = profile.headimgurl;
    } catch {
      // 未认证服务号等场景下 userinfo 可能失败
    }

    const holder = await prisma.user.findFirst({
      where: { wechatOpenid: openid },
    });

    if (holder) {
      if (session?.user?.id && session.user.id !== holder.id) {
        return fail(
          "该微信已绑定其他账号，请使用「微信登录」进入对应账号，或先退出当前账号",
        );
      }

      await prisma.user.update({
        where: { id: holder.id },
        data: {
          wechatNickname: nickname ?? holder.wechatNickname,
          wechatAvatarUrl: headimgurl ?? holder.wechatAvatarUrl,
          ...(nickname && !holder.name ? { name: nickname } : {}),
        },
      });

      if (session?.user?.id === holder.id) {
        const dest = new URL(next, base);
        dest.searchParams.set("wechat_bound", "1");
        const res = clearOauthCookies(NextResponse.redirect(dest.toString()));
        res.headers.set("Cache-Control", "no-store");
        return res;
      }

      const loginToken = signWechatLoginToken(holder.id);
      const dest = new URL("/login", base);
      dest.searchParams.set("wechat_login", loginToken);
      dest.searchParams.set("next", next);
      const res = clearOauthCookies(NextResponse.redirect(dest.toString()));
      res.headers.set("Cache-Control", "no-store");
      return res;
    }

    if (session?.user?.id) {
      const me = await prisma.user.findUnique({
        where: { id: session.user.id },
      });
      if (me?.wechatOpenid?.trim()) {
        return fail("当前账号已绑定其他微信，无法重复绑定");
      }
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          wechatOpenid: openid,
          wechatNickname: nickname,
          wechatAvatarUrl: headimgurl,
          ...(me?.name ? {} : nickname ? { name: nickname } : {}),
        },
      });
      const dest = new URL(next, base);
      dest.searchParams.set("wechat_bound", "1");
      const res = clearOauthCookies(NextResponse.redirect(dest.toString()));
      res.headers.set("Cache-Control", "no-store");
      return res;
    }

    const email = `wx_${randomBytes(10).toString("hex")}@wechat.local`;
    const passwordHash = await bcrypt.hash(
      randomBytes(32).toString("hex"),
      10,
    );
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        wechatOpenid: openid,
        wechatNickname: nickname,
        wechatAvatarUrl: headimgurl,
        name: nickname?.trim() || "微信用户",
      },
    });

    const loginToken = signWechatLoginToken(newUser.id);
    const dest = new URL("/login", base);
    dest.searchParams.set("wechat_login", loginToken);
    dest.searchParams.set("next", next);
    const res = clearOauthCookies(NextResponse.redirect(dest.toString()));
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (e) {
    return fail(e instanceof Error ? e.message : "换取 openid 失败");
  }
}
