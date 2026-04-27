"use client";

import { useEffect, useRef } from "react";
import type { WechatSharePayload } from "@/lib/wechat-ecosystem/share-defaults";

type WxSdk = {
  config: (cfg: Record<string, unknown>) => void;
  ready: (fn: () => void) => void;
  error?: (fn: (res: unknown) => void) => void;
  updateAppMessageShareData: (cfg: Record<string, unknown>) => void;
  updateTimelineShareData: (cfg: Record<string, unknown>) => void;
};

function getWx(): WxSdk | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { wx?: WxSdk }).wx;
}

function loadWxScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (getWx()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://res.wx.qq.com/open/js/jweixin-1.6.0.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("加载微信 JS-SDK 失败"));
    document.head.appendChild(s);
  });
}

function isWeChatBrowser() {
  if (typeof navigator === "undefined") return false;
  return /MicroMessenger/i.test(navigator.userAgent);
}

export function WechatShareBridge(defaults: WechatSharePayload) {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    if (!isWeChatBrowser()) return;
    ran.current = true;

    let cancelled = false;

    void (async () => {
      try {
        await loadWxScript();
        if (cancelled) return;
        const wx = getWx();
        if (!wx) return;

        const pageUrl = window.location.href.split("#")[0] ?? window.location.href;
        const jssdkRes = await fetch(
          `/api/wechat/jssdk?url=${encodeURIComponent(pageUrl)}`,
        );
        const jssdk = (await jssdkRes.json()) as {
          appId?: string;
          timestamp?: string;
          nonceStr?: string;
          signature?: string;
          error?: string;
        };
        if (!jssdkRes.ok || jssdk.error) return;

        const link =
          defaults.link.trim() ||
          pageUrl;

        const imgUrl = defaults.imgUrl.trim();
        if (!imgUrl.startsWith("https://")) {
          console.warn(
            "[WechatShareBridge] NEXT_PUBLIC_WECHAT_SHARE_IMG 需为 https 绝对地址，当前未设置或无效，分享卡片可能无图",
          );
        }

        wx.config({
          debug: false,
          appId: jssdk.appId,
          timestamp: jssdk.timestamp,
          nonceStr: jssdk.nonceStr,
          signature: jssdk.signature,
          jsApiList: ["updateAppMessageShareData", "updateTimelineShareData"],
        });
        wx.ready(() => {
          const base = {
            title: defaults.title,
            link,
            imgUrl: imgUrl || link,
          };
          wx.updateAppMessageShareData({
            ...base,
            desc: defaults.desc,
            success: () => undefined,
            fail: () => undefined,
          });
          wx.updateTimelineShareData({
            title: defaults.title,
            link,
            imgUrl: imgUrl || link,
            success: () => undefined,
            fail: () => undefined,
          });
        });
        wx.error?.(() => undefined);
      } catch {
        /* 分享失败不阻断页面 */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [defaults.title, defaults.desc, defaults.link, defaults.imgUrl]);

  return null;
}
