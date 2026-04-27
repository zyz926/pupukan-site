import type { WechatPayEnv } from "@/lib/wechat-pay/config";
import { decryptWechatAes256Gcm } from "@/lib/wechat-pay/aes-gcm";
import { verifyWechatPayV3Signature } from "@/lib/wechat-pay/rsa";
import {
  fetchWechatPlatformCertificates,
  type PlatformCertEntry,
} from "@/lib/wechat-pay/v3-client";

export type WechatNotifyHeaders = {
  serial: string | null;
  signature: string | null;
  timestamp: string | null;
  nonce: string | null;
};

export function readWechatNotifyHeaders(req: Request): WechatNotifyHeaders {
  return {
    serial: req.headers.get("wechatpay-serial"),
    signature: req.headers.get("wechatpay-signature"),
    timestamp: req.headers.get("wechatpay-timestamp"),
    nonce: req.headers.get("wechatpay-nonce"),
  };
}

let certCache: { at: number; items: PlatformCertEntry[] } | null = null;
const CERT_CACHE_MS = 6 * 60 * 60 * 1000;

async function getPlatformKeys(env: WechatPayEnv) {
  const now = Date.now();
  if (certCache && now - certCache.at < CERT_CACHE_MS) return certCache.items;
  const items = await fetchWechatPlatformCertificates(env);
  certCache = { at: now, items };
  return items;
}

export async function parseWechatTransactionNotify(params: {
  env: WechatPayEnv;
  rawBody: string;
  headers: WechatNotifyHeaders;
  skipVerify: boolean;
}): Promise<{
  outTradeNo: string;
  transactionId: string;
  tradeState: string;
}> {
  const { env, rawBody, headers, skipVerify } = params;
  const serial = headers.serial ?? "";
  const signature = headers.signature ?? "";
  const timestamp = headers.timestamp ?? "";
  const nonce = headers.nonce ?? "";
  if (!skipVerify) {
    if (!serial || !signature || !timestamp || !nonce) {
      throw new Error("缺少验签头");
    }
    const keys = await getPlatformKeys(env);
    const pem = keys.find((k) => k.serialNo === serial)?.publicKeyPem;
    if (!pem) throw new Error("未找到对应平台证书公钥");
    const ok = verifyWechatPayV3Signature(pem, timestamp, nonce, rawBody, signature);
    if (!ok) throw new Error("验签失败");
  }
  const body = JSON.parse(rawBody) as {
    resource?: {
      ciphertext?: string;
      associated_data?: string;
      nonce?: string;
    };
  };
  const res = body.resource;
  if (!res?.ciphertext || !res.nonce) throw new Error("通知体无效");
  const plain = decryptWechatAes256Gcm(
    env.apiV3Key,
    res.associated_data ?? "",
    res.nonce,
    res.ciphertext,
  );
  const tx = JSON.parse(plain) as {
    out_trade_no?: string;
    transaction_id?: string;
    trade_state?: string;
  };
  if (!tx.out_trade_no || !tx.transaction_id) throw new Error("解密结果缺少单号");
  return {
    outTradeNo: tx.out_trade_no,
    transactionId: tx.transaction_id,
    tradeState: String(tx.trade_state ?? ""),
  };
}
