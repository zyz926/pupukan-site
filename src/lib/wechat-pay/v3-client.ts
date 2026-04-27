import { randomBytes } from "crypto";
import type { WechatPayEnv } from "@/lib/wechat-pay/config";
import { decryptWechatAes256Gcm } from "@/lib/wechat-pay/aes-gcm";
import { signWechatPayV3Request } from "@/lib/wechat-pay/rsa";

const WECHAT_PAY_HOST = "https://api.mch.weixin.qq.com";

function randomNonce() {
  return randomBytes(16).toString("hex");
}

function buildAuthorization(
  env: WechatPayEnv,
  method: string,
  urlPath: string,
  body: string,
) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = randomNonce();
  const signature = signWechatPayV3Request(
    env.privateKeyPem,
    method,
    urlPath,
    timestamp,
    nonce,
    body,
  );
  return [
    `WECHATPAY2-SHA256-RSA2048 mchid="${env.mchId}"`,
    `nonce_str="${nonce}"`,
    `timestamp="${timestamp}"`,
    `serial_no="${env.mchSerialNo}"`,
    `signature="${signature}"`,
  ].join(",");
}

export async function wechatPayV3Request<T>(
  env: WechatPayEnv,
  method: "GET" | "POST",
  path: string,
  bodyObj?: unknown,
  opts?: { idempotencyKey?: string },
): Promise<T> {
  const urlPath = path.startsWith("/") ? path : `/${path}`;
  const body = bodyObj == null ? "" : JSON.stringify(bodyObj);
  const url = `${WECHAT_PAY_HOST}${urlPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      Accept: "application/json",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      Authorization: buildAuthorization(env, method, urlPath, body),
      ...(method === "POST"
        ? { "Idempotency-Key": opts?.idempotencyKey ?? randomNonce() }
        : {}),
    },
    body: method === "POST" ? body : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`WeChatPay HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
  return JSON.parse(text) as T;
}

export type PlatformCertEntry = { serialNo: string; publicKeyPem: string };

type CertificatesResponse = {
  data?: Array<{
    serial_no: string;
    encrypt_certificate: {
      algorithm: string;
      nonce: string;
      associated_data: string;
      ciphertext: string;
    };
  }>;
};

/** 拉取并解密微信平台证书，用于验签回调 */
export async function fetchWechatPlatformCertificates(
  env: WechatPayEnv,
): Promise<PlatformCertEntry[]> {
  const json = await wechatPayV3Request<CertificatesResponse>(env, "GET", "/v3/certificates");
  const list = json.data ?? [];
  const out: PlatformCertEntry[] = [];
  for (const row of list) {
    const enc = row.encrypt_certificate;
    if (!enc?.ciphertext) continue;
    const pem = decryptWechatAes256Gcm(
      env.apiV3Key,
      enc.associated_data,
      enc.nonce,
      enc.ciphertext,
    );
    out.push({ serialNo: row.serial_no, publicKeyPem: pem });
  }
  return out;
}
