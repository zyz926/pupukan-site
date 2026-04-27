"use client";

import { useEffect } from "react";

/** 微信内置浏览器：增加 class 便于样式适配，并设置安全区相关变量 */
export function WechatWebViewEnhancer() {
  useEffect(() => {
    const ua = navigator.userAgent ?? "";
    if (!/MicroMessenger/i.test(ua)) return;
    document.documentElement.classList.add("is-wechat-webview");
    document.body.classList.add("is-wechat-webview");
  }, []);

  return null;
}
