"use client";

import { useState } from "react";

/** 与仓库 .env.example 中微信段一致，便于本地粘贴后逐项填写 */
const WECHAT_ENV_TEMPLATE = `# 与根目录 .env.example 微信段一致；完整说明：docs/wechat-setup-zh.md
NEXTAUTH_URL="http://localhost:3000"
AUTH_SECRET=""

# WeChat（服务号 + 微信支付 API v3）
WECHAT_APP_ID=""
WECHAT_APP_SECRET=""
WECHAT_MCH_ID=""
WECHAT_API_V3_KEY=""
WECHAT_MCH_SERIAL_NO=""
WECHAT_PRIVATE_KEY_PEM=""
WECHAT_NOTIFY_URL=""
WECHAT_REFUND_NOTIFY_URL=""
WECHAT_JSAPI_OPENID_DEV=""
WECHAT_NOTIFY_SKIP_VERIFY="0"
PAYMENT_PROVIDER="mock"

# 前台分享卡片（改完需重新构建或重启 dev）
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_WECHAT_SHARE_TITLE=""
NEXT_PUBLIC_WECHAT_SHARE_DESC=""
NEXT_PUBLIC_WECHAT_SHARE_IMG=""
NEXT_PUBLIC_WECHAT_SHARE_LINK=""
`;

export function WechatEnvHelpClient() {
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50/90 p-4 text-sm text-blue-950">
      <p className="font-medium">在这里不能「在线填密钥」</p>
      <p className="mt-2 text-xs leading-relaxed text-blue-900/90">
        零基础分步说明见项目内{" "}
        <span className="font-mono">docs/wechat-setup-zh.md</span>
        （从公众平台/商户平台取数、填域名、验收顺序）。
      </p>
      <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-relaxed text-blue-900/90">
        <li>
          下面列表只是<strong>检查</strong>服务器里是否已配置对应环境变量，名称本身不是按钮。
        </li>
        <li>
          请在项目根目录编辑 <span className="font-mono">.env</span> 或{" "}
          <span className="font-mono">.env.local</span>
          ，保存后<strong>重启</strong>开发服务（或重新部署），再刷新本页。
        </li>
        <li>
          本页可点的操作：复制模板、以及下方「测试公众平台连通」按钮。
        </li>
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            setErr(null);
            try {
              await navigator.clipboard.writeText(WECHAT_ENV_TEMPLATE);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              setErr("复制失败：请允许剪贴板权限，或手动打开项目里的 .env.example");
            }
          }}
          className="cursor-pointer rounded-full bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
        >
          {copied ? "已复制到剪贴板" : "复制微信相关环境变量模板"}
        </button>
        {err ? <span className="text-xs text-red-700">{err}</span> : null}
      </div>
    </div>
  );
}
