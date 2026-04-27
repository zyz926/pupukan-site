/**
 * 微信支付 / 公众号配置自检（不落库、不打印密钥）
 */

import { getWechatAppSecret, getWechatPayEnv } from "@/lib/wechat-pay/config";
import { getWxJsConfigFields } from "@/lib/wechat-pay/jsapi-config";

export type FieldCheck = { name: string; ok: boolean; hint?: string };

export function checkWechatPayEnvFields(): FieldCheck[] {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const mchId = process.env.WECHAT_MCH_ID?.trim() ?? "";
  const apiV3Key = process.env.WECHAT_API_V3_KEY?.trim() ?? "";
  const mchSerialNo = process.env.WECHAT_MCH_SERIAL_NO?.trim() ?? "";
  const rawPem = process.env.WECHAT_PRIVATE_KEY_PEM?.trim() ?? "";
  const pem = rawPem.replace(/\\n/g, "\n");
  const notifyUrl = process.env.WECHAT_NOTIFY_URL?.trim() ?? "";

  const checks: FieldCheck[] = [
    { name: "WECHAT_APP_ID", ok: !!appId },
    { name: "WECHAT_MCH_ID", ok: !!mchId },
    {
      name: "WECHAT_API_V3_KEY",
      ok: apiV3Key.length === 32,
      hint: apiV3Key ? (apiV3Key.length === 32 ? undefined : "应为 32 位") : undefined,
    },
    { name: "WECHAT_MCH_SERIAL_NO", ok: !!mchSerialNo },
    {
      name: "WECHAT_PRIVATE_KEY_PEM",
      ok: pem.includes("BEGIN") && pem.includes("PRIVATE KEY"),
      hint: "商户 API 证书私钥 PEM",
    },
    {
      name: "WECHAT_NOTIFY_URL",
      ok: notifyUrl.startsWith("https://"),
      hint: "需为公网 HTTPS，与商户平台配置一致",
    },
  ];

  return checks;
}

export function isWechatPayConfigComplete(): boolean {
  return getWechatPayEnv() !== null;
}

export function checkWechatMpFields(): FieldCheck[] {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  return [
    { name: "WECHAT_APP_ID（公众号/服务号）", ok: !!appId },
    { name: "WECHAT_APP_SECRET", ok: !!secret },
  ];
}

/** 调用微信接口拉取 access_token + jsapi_ticket 并生成签名，验证 MP 凭证可用 */
export async function probeWechatJssdkChain(): Promise<{
  ok: boolean;
  message: string;
}> {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  if (!appId || !secret) {
    return { ok: false, message: "缺少 WECHAT_APP_ID 或 WECHAT_APP_SECRET" };
  }
  try {
    await getWxJsConfigFields(
      appId,
      secret,
      "https://example.com/wechat-health-probe",
    );
    return {
      ok: true,
      message:
        "已连通微信公众平台：access_token、jsapi_ticket 与签名计算正常（示例 URL 仅用于探测）。",
    };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : String(e),
    };
  }
}
