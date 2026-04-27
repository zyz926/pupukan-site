import type { ShowcasePattern } from "@/components/quilt-shop-client";
import { toAbsoluteUrl } from "@/lib/seo/site-url";

type ProductRow = {
  name: string;
  description: string | null;
  slug: string;
};

/**
 * schema.org Product + 多规格 Offer（按花型/SKU）
 * @see https://developers.google.com/search/docs/appearance/structured-data/product
 */
export function buildProductJsonLd(params: {
  product: ProductRow;
  patterns: ShowcasePattern[];
  skuStockByPatternId: Map<string, number>;
  canonicalPath: string;
  includeWebSite?: boolean;
}) {
  const {
    product,
    patterns,
    skuStockByPatternId,
    canonicalPath,
    includeWebSite,
  } = params;
  const base = toAbsoluteUrl("/");
  const canonical = toAbsoluteUrl(canonicalPath);
  const desc =
    product.description?.trim() ||
    `${product.name}：在线预览花型，选购绗缝床盖。`;

  const images = Array.from(
    new Set(
      patterns
        .map((p) => [p.imageUrl, p.thumbUrl].filter(Boolean))
        .flat()
        .map((u) => toAbsoluteUrl(u)),
    ),
  ).filter(Boolean);

  const offerNodes = patterns.map((p) => {
    const stock = skuStockByPatternId.get(p.id) ?? 0;
    const price = (p.priceCents / 100).toFixed(2);
    return {
      "@type": "Offer" as const,
      name: `${product.name} — ${p.name}`,
      url: canonical,
      price,
      priceCurrency: "CNY",
      priceValidUntil: new Date(
        Date.now() + 365 * 24 * 60 * 60 * 1000,
      )
        .toISOString()
        .slice(0, 10),
      availability:
        stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    };
  });

  const productNode: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${canonical}#product`,
    name: product.name,
    description: desc,
    url: canonical,
    ...(images.length ? { image: images } : {}),
    brand: {
      "@type": "Brand",
      name: "铺铺看",
    },
    ...(offerNodes.length
      ? {
          offers: offerNodes.length === 1 ? offerNodes[0] : offerNodes,
        }
      : {}),
  };

  const graph: Record<string, unknown>[] = [productNode];

  if (includeWebSite) {
    graph.unshift({
      "@type": "WebSite",
      "@id": `${base}#website`,
      name: "铺铺看 · 绗缝床盖",
      url: base,
      publisher: {
        "@type": "Organization",
        name: "铺铺看",
        url: base,
      },
    });
  }

  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "首页",
        item: base,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: product.name,
        item: canonical,
      },
    ],
  });

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
