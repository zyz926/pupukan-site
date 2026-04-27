import crypto from "crypto";

export function signWechatPayV3Request(
  privateKeyPem: string,
  method: string,
  urlPath: string,
  timestampSec: string,
  nonceStr: string,
  body: string,
): string {
  const message = `${method.toUpperCase()}\n${urlPath}\n${timestampSec}\n${nonceStr}\n${body}\n`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(message);
  sign.end();
  return sign.sign(privateKeyPem, "base64");
}

/** JSAPI 调起支付 paySign（商户私钥 RSA-SHA256） */
export function signWechatJsapiPayParams(
  privateKeyPem: string,
  appId: string,
  timestamp: string,
  nonceStr: string,
  packageStr: string,
): string {
  const message = `${appId}\n${timestamp}\n${nonceStr}\n${packageStr}\n`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(message);
  sign.end();
  return sign.sign(privateKeyPem, "base64");
}

export function verifyWechatPayV3Signature(
  publicKeyPem: string,
  timestamp: string,
  nonce: string,
  body: string,
  signatureBase64: string,
): boolean {
  const message = `${timestamp}\n${nonce}\n${body}\n`;
  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(message);
  verifier.end();
  return verifier.verify(publicKeyPem, signatureBase64, "base64");
}
