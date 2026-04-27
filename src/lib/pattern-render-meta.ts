import { prisma } from "@/lib/db";

export type PatternRenderMeta = {
  scale: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  tileMode: "cover" | "tile" | "layout";
  quiltStrength: "light" | "medium" | "strong";
  tileImageUrl?: string;
  layoutImageUrl?: string;
  realImageUrl?: string;
};

const DEFAULT_META: PatternRenderMeta = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotationDeg: 0,
  tileMode: "cover",
  quiltStrength: "medium",
  tileImageUrl: undefined,
  layoutImageUrl: undefined,
  realImageUrl: undefined,
};

function sanitizeMeta(input?: Partial<PatternRenderMeta>): PatternRenderMeta {
  const scaleRaw = Number(input?.scale ?? DEFAULT_META.scale);
  const scale = Number.isFinite(scaleRaw)
    ? Math.min(2, Math.max(0.4, scaleRaw))
    : DEFAULT_META.scale;
  const oxRaw = Number(input?.offsetX ?? DEFAULT_META.offsetX);
  const oyRaw = Number(input?.offsetY ?? DEFAULT_META.offsetY);
  const rotationRaw = Number(input?.rotationDeg ?? DEFAULT_META.rotationDeg);
  const tileMode =
    input?.tileMode === "tile" || input?.tileMode === "layout"
      ? input.tileMode
      : "cover";
  const quiltStrength =
    input?.quiltStrength === "light" ||
    input?.quiltStrength === "strong" ||
    input?.quiltStrength === "medium"
      ? input.quiltStrength
      : DEFAULT_META.quiltStrength;
  return {
    scale,
    offsetX: Number.isFinite(oxRaw) ? oxRaw : DEFAULT_META.offsetX,
    offsetY: Number.isFinite(oyRaw) ? oyRaw : DEFAULT_META.offsetY,
    rotationDeg: Number.isFinite(rotationRaw)
      ? rotationRaw
      : DEFAULT_META.rotationDeg,
    tileMode,
    quiltStrength,
    tileImageUrl:
      typeof input?.tileImageUrl === "string" ? input.tileImageUrl : undefined,
    layoutImageUrl:
      typeof input?.layoutImageUrl === "string"
        ? input.layoutImageUrl
        : undefined,
    realImageUrl:
      typeof input?.realImageUrl === "string"
        ? input.realImageUrl
        : undefined,
  };
}

export async function setPatternRenderMeta(
  patternId: string,
  meta?: Partial<PatternRenderMeta>,
) {
  if (!patternId) return;
  const delegate = (
    prisma as unknown as {
      patternRenderMeta?: {
        upsert: (args: unknown) => Promise<unknown>;
      };
    }
  ).patternRenderMeta;
  if (!delegate) {
    console.warn(
      "[pattern-render-meta] prisma.patternRenderMeta is unavailable. Skip write.",
    );
    return;
  }
  const normalized = sanitizeMeta(meta);
  await delegate.upsert({
    where: { patternId },
    update: normalized,
    create: {
      patternId,
      ...normalized,
    },
  });
}

export async function getPatternRenderMetaMap(patternIds: string[]) {
  const out: Record<string, PatternRenderMeta> = {};
  if (patternIds.length === 0) return out;
  const delegate = (
    prisma as unknown as {
      patternRenderMeta?: {
        findMany: (args: unknown) => Promise<
          Array<{
            patternId: string;
            scale: number;
            offsetX: number;
            offsetY: number;
            rotationDeg: number;
            tileMode: string;
            quiltStrength: string;
            tileImageUrl: string | null;
            layoutImageUrl: string | null;
            realImageUrl: string | null;
          }>
        >;
      };
    }
  ).patternRenderMeta;
  if (!delegate) {
    console.warn(
      "[pattern-render-meta] prisma.patternRenderMeta is unavailable. Using defaults.",
    );
    for (const id of patternIds) {
      out[id] = sanitizeMeta(undefined);
    }
    return out;
  }
  const rows = await delegate.findMany({
    where: {
      patternId: { in: patternIds },
    },
  });
  const map = new Map(rows.map((row) => [row.patternId, row]));
  for (const id of patternIds) {
    const row = map.get(id);
    out[id] = sanitizeMeta(
      row
        ? {
            scale: row.scale,
            offsetX: row.offsetX,
            offsetY: row.offsetY,
            rotationDeg: row.rotationDeg,
            tileMode:
              row.tileMode === "tile" || row.tileMode === "layout"
                ? row.tileMode
                : "cover",
            quiltStrength:
              row.quiltStrength === "light" ||
              row.quiltStrength === "strong" ||
              row.quiltStrength === "medium"
                ? row.quiltStrength
                : "medium",
            tileImageUrl: row.tileImageUrl ?? undefined,
            layoutImageUrl: row.layoutImageUrl ?? undefined,
            realImageUrl: row.realImageUrl ?? undefined,
          }
        : undefined,
    );
  }
  return out;
}

