/**
 * 微信支付 API v3 配置（服务端）。敏感信息仅放在环境变量中。
 * 文档：https://pay.weixin.qq.com/doc/v3/merchant/4012791860
 */

export type WechatPayEnv = {
  appId: string;
  mchId: string;
  apiV3Key: string;
  mchSerialNo: string;
  privateKeyPem: string;
  notifyUrl: string;
};

function readPem(raw: string | undefined) {
  if (!raw?.trim()) return "";
  return raw.replace(/\\n/g, "\n").trim();
}

export function getWechatPayEnv(): WechatPayEnv | null {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const mchId = process.env.WECHAT_MCH_ID?.trim() ?? "";
  const apiV3Key = process.env.WECHAT_API_V3_KEY?.trim() ?? "";
  const mchSerialNo = process.env.WECHAT_MCH_SERIAL_NO?.trim() ?? "";
  const privateKeyPem = readPem(process.env.WECHAT_PRIVATE_KEY_PEM);
  const notifyUrl = process.env.WECHAT_NOTIFY_URL?.trim() ?? "";
  if (!appId || !mchId || !apiV3Key || !mchSerialNo || !privateKeyPem || !notifyUrl) {
    return null;
  }
  return { appId, mchId, apiV3Key, mchSerialNo, privateKeyPem, notifyUrl };
}

export function getWechatAppSecret(): string {
  return process.env.WECHAT_APP_SECRET?.trim() ?? "";
}
