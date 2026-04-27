import { NextResponse } from "next/server";
import { getWechatAppSecret } from "@/lib/wechat-pay/config";
import { getWxJsConfigFields } from "@/lib/wechat-pay/jsapi-config";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url") ?? "";
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  if (!appId || !secret || !url) {
    return NextResponse.json({ error: "MISSING_CONFIG_OR_URL" }, { status: 400 });
  }
  try {
    const fields = await getWxJsConfigFields(appId, secret, url);
    return NextResponse.json(fields);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "FAILED" },
      { status: 500 },
    );
  }
}
