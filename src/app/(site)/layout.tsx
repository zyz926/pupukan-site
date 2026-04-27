import { SiteHeader } from "@/components/site-header";
import { PageViewReporter } from "@/components/page-view-reporter";
import { WechatShareBridge } from "@/components/wechat/WechatShareBridge";
import { WechatWebViewEnhancer } from "@/components/wechat/WechatWebViewEnhancer";
import { getWechatShareDefaultsForClient } from "@/lib/wechat-ecosystem/share-defaults";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const share = getWechatShareDefaultsForClient();
  return (
    <>
      <WechatWebViewEnhancer />
      <WechatShareBridge {...share} />
      <SiteHeader />
      <PageViewReporter />
      {children}
    </>
  );
}
