import crypto from "crypto";

type TokenResp = {
  access_token?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
};

type TicketResp = {
  ticket?: string;
  expires_in?: number;
  errcode?: number;
  errmsg?: string;
};

let tokenCache: { token: string; exp: number } | null = null;
let ticketCache: { ticket: string; exp: number } | null = null;

async function getAccessToken(appId: string, secret: string) {
  const now = Date.now();
  if (tokenCache && tokenCache.exp > now + 60_000) return tokenCache.token;
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}`;
  const res = await fetch(url);
  const j = (await res.json()) as TokenResp;
  if (!j.access_token) {
    throw new Error(`access_token: ${JSON.stringify(j)}`);
  }
  tokenCache = {
    token: j.access_token,
    exp: now + (j.expires_in ?? 7200) * 1000,
  };
  return j.access_token;
}

async function getJsapiTicket(accessToken: string) {
  const now = Date.now();
  if (ticketCache && ticketCache.exp > now + 60_000) return ticketCache.ticket;
  const url = `https://api.weixin.qq.com/cgi-bin/ticket/getticket?access_token=${encodeURIComponent(accessToken)}&type=jsapi`;
  const res = await fetch(url);
  const j = (await res.json()) as TicketResp;
  if (!j.ticket) {
    throw new Error(`jsapi_ticket: ${JSON.stringify(j)}`);
  }
  ticketCache = {
    ticket: j.ticket,
    exp: now + (j.expires_in ?? 7200) * 1000,
  };
  return j.ticket;
}

export function buildWxJsConfigSignature(
  jsapiTicket: string,
  nonceStr: string,
  timestamp: string,
  url: string,
) {
  const raw = `jsapi_ticket=${jsapiTicket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`;
  return crypto.createHash("sha1").update(raw).digest("hex");
}

export async function getWxJsConfigFields(appId: string, appSecret: string, pageUrl: string) {
  const token = await getAccessToken(appId, appSecret);
  const ticket = await getJsapiTicket(token);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = crypto.randomBytes(8).toString("hex");
  const signature = buildWxJsConfigSignature(ticket, nonceStr, timestamp, pageUrl);
  return { appId, timestamp, nonceStr, signature };
}
