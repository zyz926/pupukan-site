"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** OAuth 回调后携带 wechat_login 一次性令牌，在此完成 Session 建立 */
export function WechatLoginConsumer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const done = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (done.current) return;
    const token = searchParams.get("wechat_login")?.trim();
    if (!token) return;
    done.current = true;

    const nextRaw = searchParams.get("next")?.trim() ?? "/";
    const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

    void (async () => {
      try {
        const res = await signIn("wechat-token", {
          token,
          redirect: false,
        });
        if (res?.error) {
          setError("微信登录失败，请重试或改用邮箱登录。");
          return;
        }
        const url = new URL(window.location.href);
        url.searchParams.delete("wechat_login");
        url.searchParams.delete("next");
        window.history.replaceState({}, "", url.pathname + url.search);
        router.replace(next);
        router.refresh();
      } catch {
        setError("微信登录失败，请重试或改用邮箱登录。");
      }
    })();
  }, [router, searchParams]);

  return error ? (
    <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
  ) : null;
}
