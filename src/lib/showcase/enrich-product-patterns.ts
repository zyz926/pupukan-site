import { getPatternRenderMetaMap } from "@/lib/pattern-render-meta";
import { uploadUrlExists } from "@/lib/storage";
import type { ShowcasePattern } from "@/components/quilt-shop-client";

export type ProductForShowcase = {
  id: string;
  name: string;
  basePriceCents: number;
  description: string | null;
  patterns: {
    id: string;
    name: string;
    imageUrl: string;
    thumbUrl: string | null;
    realImageUrl: string | null;
  }[];
  skus: {
    id: string;
    patternId: string;
    priceCents: number;
    stock: number;
  }[];
};

export async function enrichPatternsForShowcase(
  product: ProductForShowcase,
): Promise<{ validPatterns: ShowcasePattern[]; productName: string }> {
  const patterns = product.patterns.map((p) => {
    const sku = product.skus.find((s) => s.patternId === p.id);
    return {
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      thumbUrl: p.thumbUrl ?? p.imageUrl,
      realImageUrl: p.realImageUrl ?? "",
      skuId: sku?.id ?? "",
      priceCents: sku?.priceCents ?? product.basePriceCents,
      stock: sku?.stock ?? 0,
    };
  });

  const renderMetaMap = await getPatternRenderMetaMap(patterns.map((p) => p.id));
  const enrichedPatterns = await Promise.all(
    patterns.map(async (p) => {
      const meta = renderMetaMap[p.id];
      const safeImage = (await uploadUrlExists(p.imageUrl)) ? p.imageUrl : "";
      const safeThumb = (await uploadUrlExists(p.thumbUrl))
        ? p.thumbUrl
        : safeImage;
      const realCandidate = meta?.realImageUrl ?? p.realImageUrl ?? "";
      const safeReal = (await uploadUrlExists(realCandidate))
        ? realCandidate ?? ""
        : "";
      const tileUrl = meta?.tileImageUrl ?? null;
      const layoutUrl = meta?.layoutImageUrl ?? null;
      const safeTile = (await uploadUrlExists(tileUrl)) ? tileUrl : null;
      const safeLayout = (await uploadUrlExists(layoutUrl)) ? layoutUrl : null;
      return {
        ...p,
        imageUrl: safeImage,
        thumbUrl: safeThumb,
        realImageUrl: safeReal,
        renderScale: meta?.scale ?? 1,
        renderOffsetX: meta?.offsetX ?? 0,
        renderOffsetY: meta?.offsetY ?? 0,
        renderRotationDeg: meta?.rotationDeg ?? 0,
        renderMode: (meta?.tileMode ?? "cover") as ShowcasePattern["renderMode"],
        renderQuiltStrength: (meta?.quiltStrength ??
          "medium") as ShowcasePattern["renderQuiltStrength"],
        tileImageUrl: safeTile,
        layoutImageUrl: safeLayout,
      };
    }),
  );

  const validPatterns = enrichedPatterns.filter((x) => x.skuId && x.imageUrl);
  return { validPatterns, productName: product.name };
}
