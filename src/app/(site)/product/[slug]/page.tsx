import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ShowcaseStorefront } from "@/components/showcase/ShowcaseStorefront";
import { enrichPatternsForShowcase } from "@/lib/showcase/enrich-product-patterns";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const products = await prisma.product.findMany({
    where: { published: true },
    select: { slug: true },
  });
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: { patterns: { take: 1 } },
  });
  if (!product) {
    return { title: "商品未找到" };
  }
  const title = `${product.name} · 铺铺看 · 花型展示`;
  const description =
    product.description?.trim() ||
    `${product.name}：在线预览花型与铺床效果。`;
  const path = `/product/${slug}`;

  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "zh_CN",
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: path,
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, published: true },
    include: {
      patterns: { orderBy: { sortOrder: "asc" } },
      skus: true,
    },
  });
  if (!product) notFound();

  const { validPatterns, productName } = await enrichPatternsForShowcase(product);
  return (
    <ShowcaseStorefront
      patterns={validPatterns}
      productName={productName}
      heroTitle={product.name}
    />
  );
}
