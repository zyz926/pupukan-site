import { ZCOOL_QingKe_HuangYou } from "next/font/google";
import { QuiltShopClient } from "@/components/quilt-shop-client";
import type { ShowcasePattern } from "@/components/quilt-shop-client";

const brandDisplay = ZCOOL_QingKe_HuangYou({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

type Props = {
  patterns: ShowcasePattern[];
  productName: string;
  /** 大标题：首页为「铺铺看」，独立产品页可为商品名 */
  heroTitle: string;
  /** 首页使用原先单列 + 浮动加购；商品页使用侧栏布局 */
  storefrontVariant?: "home" | "product";
};

export function ShowcaseStorefront({
  patterns,
  productName,
  heroTitle,
  storefrontVariant = "product",
}: Props) {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-gradient-to-b from-[#faf9f6] via-[#f3f1ec] to-[#e8f2f0]">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2394a3b8' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />
      <div className="pointer-events-none absolute -left-24 top-24 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-32 h-72 w-72 rounded-full bg-amber-200/25 blur-3xl" />

      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
        <header className="mb-8 text-center sm:mb-10">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/60 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.28em] text-stone-500 shadow-sm backdrop-blur-sm sm:text-[11px]">
            绗缝床盖
          </p>
          <h1
            className={`${brandDisplay.className} mt-1 bg-gradient-to-br from-teal-600 via-emerald-700 to-cyan-800 bg-clip-text text-[2.65rem] leading-[1.08] tracking-wide text-transparent drop-shadow-[0_1px_2px_rgba(15,118,110,0.2)] sm:text-5xl md:text-6xl`}
          >
            {heroTitle}
          </h1>
        </header>

        <section className="mx-auto w-full max-w-4xl rounded-2xl border border-white/70 bg-white/75 p-5 shadow-[0_12px_48px_-16px_rgba(15,23,42,0.14)] ring-1 ring-stone-900/5 backdrop-blur-md sm:rounded-3xl sm:p-7 md:p-8">
          <QuiltShopClient
            patterns={patterns}
            productName={productName}
            storefrontVariant={storefrontVariant}
          />
        </section>
      </main>
    </div>
  );
}
