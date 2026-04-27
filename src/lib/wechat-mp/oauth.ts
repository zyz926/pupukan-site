import { randomBytes } from "crypto";

const WECHAT_OAUTH = "https://open.weixin.qq.com/connect/oauth2/authorize";

/** 与微信后台「网页授权回调域名」一致，需为公网 HTTPS（本地可用内网穿透域名） */
export function getWechatOAuthBaseUrl() {
  const raw = process.env.NEXTAUTH_URL?.trim() || process.env.AUTH_URL?.trim() || "";
  if (!raw) {
    throw new Error("请配置 NEXTAUTH_URL（或 AUTH_URL）作为网页授权与回调的站点根地址");
  }
  return raw.replace(/\/$/, "");
}

export function getWechatOAuthRedirectUri() {
  return `${getWechatOAuthBaseUrl()}/api/wechat/oauth/callback`;
}

export function generateOAuthState() {
  return randomBytes(16).toString("hex");
}

export function buildWechatServiceAccountAuthorizeUrl(params: {
  appId: string;
  state: string;
  scope?: "snsapi_base" | "snsapi_userinfo";
}) {
  const redirectUri = getWechatOAuthRedirectUri();
  const scope = params.scope ?? "snsapi_userinfo";
  const qs = new URLSearchParams({
    appid: params.appId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope,
    state: params.state,
  });
  return `${WECHAT_OAUTH}?${qs.toString()}#wechat_redirect`;
}

export function sanitizeOAuthNext(next: string | null | undefined) {
  const v = (next ?? "").trim();
  if (!v.startsWith("/") || v.startsWith("//")) return "/account/messages";
  return v;
}

type TokenResp = {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  openid?: string;
  scope?: string;
  errcode?: number;
  errmsg?: string;
};

export type WechatOAuthToken = {
  openid: string;
  accessToken: string;
  scope?: string;
};

export async function exchangeWechatOAuthCode(params: {
  appId: string;
  appSecret: string;
  code: string;
}): Promise<WechatOAuthToken> {
  const url = new URL("https://api.weixin.qq.com/sns/oauth2/access_token");
  url.searchParams.set("appid", params.appId);
  url.searchParams.set("secret", params.appSecret);
  url.searchParams.set("code", params.code);
  url.searchParams.set("grant_type", "authorization_code");
  const res = await fetch(url.toString());
  const j = (await res.json()) as TokenResp;
  if (j.errcode) {
    throw new Error(`oauth2: ${j.errcode} ${j.errmsg ?? ""}`);
  }
  if (!j.openid || !j.access_token) {
    throw new Error("oauth2: 未返回 openid 或 access_token");
  }
  return { openid: j.openid, accessToken: j.access_token, scope: j.scope };
}

type SnsUserInfoResp = {
  openid?: string;
  nickname?: string;
  headimgurl?: string;
  errcode?: number;
  errmsg?: string;
};

/** snsapi_userinfo 下使用网页授权 access_token 拉取用户资料 */
export async function fetchWechatSnsUserInfo(params: {
  accessToken: string;
  openid: string;
}): Promise<{ nickname: string | null; headimgurl: string | null }> {
  const url = new URL("https://api.weixin.qq.com/sns/userinfo");
  url.searchParams.set("access_token", params.accessToken);
  url.searchParams.set("openid", params.openid);
  url.searchParams.set("lang", "zh_CN");
  const res = await fetch(url.toString());
  const j = (await res.json()) as SnsUserInfoResp;
  if (j.errcode) {
    throw new Error(`sns/userinfo: ${j.errcode} ${j.errmsg ?? ""}`);
  }
  const nickname = j.nickname?.trim() ? j.nickname.trim().slice(0, 128) : null;
  const headimgurl = j.headimgurl?.trim() ? j.headimgurl.trim().slice(0, 512) : null;
  return { nickname, headimgurl };
}
