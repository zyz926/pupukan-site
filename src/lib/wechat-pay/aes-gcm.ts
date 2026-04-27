import crypto from "crypto";

/**
 * 解密微信支付 v3 资源（证书、支付结果通知等），算法 AEAD_AES_256_GCM。
 */
export function decryptWechatAes256Gcm(
  apiV3Key: string,
  associatedData: string,
  nonceStr: string,
  ciphertextBase64: string,
): string {
  const key = Buffer.from(apiV3Key, "utf8");
  if (key.length !== 32) {
    throw new Error("WECHAT_API_V3_KEY 必须为 32 字节（微信商户平台设置的 APIv3 密钥）");
  }
  const nonce = Buffer.from(nonceStr, "utf8");
  const buf = Buffer.from(ciphertextBase64, "base64");
  const authTag = buf.subarray(buf.length - 16);
  const data = buf.subarray(0, buf.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, nonce);
  decipher.setAuthTag(authTag);
  if (associatedData) decipher.setAAD(Buffer.from(associatedData, "utf8"));
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
