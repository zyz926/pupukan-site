import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getWechatAppSecret } from "@/lib/wechat-pay/config";

export async function SiteHeader() {
  const session = await auth();

  const appId = process.env.WECHAT_APP_ID?.trim() ?? "";
  const secret = getWechatAppSecret();
  const hasWechatMp = !!(appId && secret);

  let showWechatBind = false;
  if (session?.user?.id && hasWechatMp) {
    const u = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { wechatOpenid: true },
    });
    showWechatBind = !u?.wechatOpenid?.trim();
  }

  return (
    <header className="sticky top-0 z-10 border-b border-stone-200/90 bg-[#faf9f6]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-4 text-sm font-medium text-stone-800 sm:gap-6">
          <Link href="/" className="transition hover:text-teal-900">
            首页
          </Link>
          {session?.user ? (
            <Link href="/account/messages" className="transition hover:text-teal-900">
              消息
            </Link>
          ) : null}
          <Link href={session?.user ? "/account/messages" : "/login"} className="transition hover:text-teal-900">
            {session?.user ? "我的" : "登录"}
          </Link>
          {!session?.user && hasWechatMp ? (
            <Link
              href="/api/wechat/oauth/start?next=%2Faccount%2Fmessages"
              className="transition hover:text-teal-900"
            >
              微信登录
            </Link>
          ) : null}
          {session?.user && showWechatBind ? (
            <Link
              href="/api/wechat/oauth/start?next=%2Faccount%2Fmessages"
              className="transition hover:text-teal-900"
            >
              绑定微信
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
