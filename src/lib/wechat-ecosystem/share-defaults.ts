/**
 * 微信内分享文案（需 NEXT_PUBLIC_* 以便客户端读取；图片须为 https 绝对地址）
 */

export type WechatSharePayload = {
  title: string;
  desc: string;
  /** 分享链接，默认当前页由客户端填充 */
  link: string;
  /** 缩略图，须 https */
  imgUrl: string;
};

function absUrl(base: string, pathOrUrl: string): string {
  const t = pathOrUrl.trim();
  if (!t) return "";
  if (t.startsWith("https://") || t.startsWith("http://")) return t;
  const b = base.replace(/\/$/, "");
  const p = t.startsWith("/") ? t : `/${t}`;
  return `${b}${p}`;
}

export function getWechatShareDefaultsForClient(): WechatSharePayload {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ?? "";
  const title =
    process.env.NEXT_PUBLIC_WECHAT_SHARE_TITLE?.trim() ||
    "绗缝床盖 · 铺铺看";
  const desc =
    process.env.NEXT_PUBLIC_WECHAT_SHARE_DESC?.trim() || "花型预览与订购";
  const imgRaw = process.env.NEXT_PUBLIC_WECHAT_SHARE_IMG?.trim() ?? "";
  const imgUrl = imgRaw ? absUrl(base, imgRaw) : "";
  const link = process.env.NEXT_PUBLIC_WECHAT_SHARE_LINK?.trim() || "";
  return {
    title,
    desc,
    link,
    imgUrl,
  };
}
