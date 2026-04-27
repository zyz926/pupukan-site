import { NextResponse } from "next/server";
import { getWechatAppSecret } from "@/lib/wechat-pay/config";
import {
  buildWechatServiceAccountAuthorizeUrl,
  generateOAuthState,
  sanitizeOAuthNext,
} from "@/lib/wechat-mp/oauth";

const STATE_COOKIE = "wechat_oauth_state";
const NEXT_COOKIE = "wechat_oauth_next";

/** 发起服务号网页授权（支持未登录：仅微信注册/登录；已登录：绑定或刷新资料） */
export async function GET(req: Request) {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  if (!appId || !secret) {
    return NextResponse.json(
      { error: "缺少 WECHAT_APP_ID 或 WECHAT_APP_SECRET，无法发起服务号授权" },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(req.url);
  const next = sanitizeOAuthNext(searchParams.get("next"));
  const state = generateOAuthState();

  let authorizeUrl: string;
  try {
    authorizeUrl = buildWechatServiceAccountAuthorizeUrl({
      appId,
      state,
      scope: "snsapi_userinfo",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "配置错误" },
      { status: 500 },
    );
  }

  const res = NextResponse.redirect(authorizeUrl);
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    maxAge: 600,
    path: "/",
  });
  res.cookies.set(NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    maxAge: 600,
    path: "/",
  });
  return res;
}
