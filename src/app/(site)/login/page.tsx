import { Suspense } from "react";
import { SiteLoginForm } from "@/components/site-login-form";
import { WechatServiceAccountEntry } from "@/components/wechat/WechatServiceAccountEntry";
import { WechatLoginConsumer } from "@/components/wechat/WechatLoginConsumer";

export default async function SiteLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ wechat_err?: string }>;
}) {
  const { wechat_err } = await searchParams;
  const errText = wechat_err
    ? (() => {
        try {
          return decodeURIComponent(wechat_err);
        } catch {
          return wechat_err;
        }
      })()
    : null;

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-5xl flex-col items-center justify-center px-4 py-10">
      <Suspense fallback={null}>
        <WechatLoginConsumer />
      </Suspense>
      {errText ? (
        <p
          role="alert"
          className="mb-4 w-full max-w-sm rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {errText}
        </p>
      ) : null}
      <SiteLoginForm />
      <div className="w-full max-w-sm">
        <WechatServiceAccountEntry />
      </div>
    </div>
  );
}
