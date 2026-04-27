type Check = {
  key: string;
  required: boolean;
  note?: string;
};

function hasValue(key: string) {
  const raw = process.env[key];
  return typeof raw === "string" && raw.trim().length > 0;
}

function getChecks(): Check[] {
  const checks: Check[] = [
    { key: "DATABASE_URL", required: true },
    { key: "AUTH_SECRET", required: true },
    { key: "NEXTAUTH_URL", required: true },
    { key: "S3_ENDPOINT", required: true },
    { key: "S3_REGION", required: true },
    { key: "S3_BUCKET", required: true },
    { key: "S3_ACCESS_KEY", required: true },
    { key: "S3_SECRET_KEY", required: true },
    { key: "S3_PUBLIC_BASE_URL", required: true },
  ];

  const enableWechatAuth = hasValue("WECHAT_APP_ID") || hasValue("WECHAT_APP_SECRET");
  if (enableWechatAuth) {
    checks.push({ key: "WECHAT_APP_ID", required: true, note: "启用微信登录时必填" });
    checks.push({
      key: "WECHAT_APP_SECRET",
      required: true,
      note: "启用微信登录时必填",
    });
  }

  const enableWechatPay =
    hasValue("WECHAT_MCH_ID") ||
    hasValue("WECHAT_API_V3_KEY") ||
    hasValue("WECHAT_MCH_SERIAL_NO") ||
    hasValue("WECHAT_PRIVATE_KEY_PEM") ||
    hasValue("WECHAT_NOTIFY_URL");
  if (enableWechatPay) {
    checks.push({ key: "WECHAT_MCH_ID", required: true, note: "启用微信支付时必填" });
    checks.push({
      key: "WECHAT_API_V3_KEY",
      required: true,
      note: "启用微信支付时必填",
    });
    checks.push({
      key: "WECHAT_MCH_SERIAL_NO",
      required: true,
      note: "启用微信支付时必填",
    });
    checks.push({
      key: "WECHAT_PRIVATE_KEY_PEM",
      required: true,
      note: "启用微信支付时必填",
    });
    checks.push({
      key: "WECHAT_NOTIFY_URL",
      required: true,
      note: "启用微信支付时必填",
    });
  }

  return checks;
}

function main() {
  const checks = getChecks();
  const missing: Check[] = [];
  for (const check of checks) {
    if (check.required && !hasValue(check.key)) {
      missing.push(check);
    }
  }

  if (missing.length === 0) {
    console.log("Vercel env check passed.");
    return;
  }

  console.error("Missing required env vars for production:");
  for (const item of missing) {
    console.error(`- ${item.key}${item.note ? ` (${item.note})` : ""}`);
  }
  process.exit(1);
}

main();
