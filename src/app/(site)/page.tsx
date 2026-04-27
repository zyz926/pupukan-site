import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { unstable_cache } from "next/cache";
import { ShowcaseStorefront } from "@/components/showcase/ShowcaseStorefront";
import { enrichPatternsForShowcase } from "@/lib/showcase/enrich-product-patterns";

const getHomeProductCached = unstable_cache(
  async () =>
    prisma.product.findFirst({
      where: { published: true },
      include: {
        patterns: { orderBy: { sortOrder: "asc" } },
        skus: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  ["home_product_cache"],
  { revalidate: 300 },
);

export async function generateMetadata(): Promise<Metadata> {
  const product = await getHomeProductCached();
  const title = product
    ? `${product.name} · 铺铺看 · 花型展示`
    : "铺铺看 · 绗缝床盖 · 花型预览";
  const description =
    product?.description?.trim() ||
    "在线预览花型与 3D 铺床效果，当前站点仅提供展示体验。";

  return {
    title: { absolute: title },
    description,
    keywords: ["绗缝", "床盖", "花型", "定制", product?.name].filter(
      Boolean,
    ) as string[],
    openGraph: {
      title,
      description,
      type: "website",
      locale: "zh_CN",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: "/",
    },
    robots: { index: true, follow: true },
  };
}

export default async function HomePage() {
  const product = await getHomeProductCached();

  if (!product) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center text-zinc-600">
        <p>暂无上架商品，请稍后再来。</p>
      </div>
    );
  }

  const { validPatterns, productName } = await enrichPatternsForShowcase(product);
  return (
    <ShowcaseStorefront
      patterns={validPatterns}
      productName={productName}
      heroTitle="铺铺看"
      storefrontVariant="home"
    />
  );
}
