import Link from "next/link";
import { auth } from "@/auth";
import { getWechatAppSecret } from "@/lib/wechat-pay/config";

/** 登录页：微信一键注册/登录（openid）或已登录用户绑定 */
export async function WechatServiceAccountEntry() {
  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const hasMp = !!appId && !!getWechatAppSecret();
  if (!hasMp) return null;

  const session = await auth();
  const nextTarget = encodeURIComponent("/account/messages");

  if (session?.user?.id) {
    return (
      <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50/60 p-4 text-left text-sm text-teal-950">
        <p className="font-medium">微信公众号</p>
        <p className="mt-1 text-teal-900/85">
          若尚未绑定，可授权以在微信内快速登录并同步资料。
        </p>
        <Link
          href={`/api/wechat/oauth/start?next=${nextTarget}`}
          className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-teal-700 px-5 text-sm font-medium text-white hover:bg-teal-800"
        >
          绑定 / 更新微信资料
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-left text-sm text-emerald-950">
      <p className="font-medium">微信注册 / 登录</p>
      <p className="mt-1 leading-relaxed text-emerald-900/90">
        使用服务号网页授权，仅首次需在微信内确认；系统将自动创建账号（无需邮箱密码）。也可在上方使用邮箱登录。
      </p>
      <Link
        href={`/api/wechat/oauth/start?next=${nextTarget}`}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-medium text-white hover:bg-emerald-700"
      >
        微信一键登录
      </Link>
    </div>
  );
}
