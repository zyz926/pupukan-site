import { prisma } from "@/lib/db";

export type PatternPhotoCandidate = {
  id: string;
  createdAt: string;
  productId: string;
  name: string;
  priceCents: number;
  sourceImageUrl: string;
  tileImageUrl: string;
  layoutImageUrl: string;
  previewImageUrl?: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  mode: "tile" | "layout";
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  publishedPatternId?: string;
};

function normalizeCandidate(input: PatternPhotoCandidate): PatternPhotoCandidate {
  return {
    ...input,
    mode: input.mode === "layout" ? "layout" : "tile",
    scale: Number.isFinite(input.scale) ? input.scale : 1,
    offsetX: Number.isFinite(input.offsetX) ? input.offsetX : 0,
    offsetY: Number.isFinite(input.offsetY) ? input.offsetY : 0,
    rotationDeg: Number.isFinite(input.rotationDeg) ? input.rotationDeg : 0,
    previewImageUrl: input.previewImageUrl || input.layoutImageUrl,
    cropX: Number.isFinite(input.cropX) ? input.cropX : 0.16,
    cropY: Number.isFinite(input.cropY) ? input.cropY : 0.38,
    cropW: Number.isFinite(input.cropW) ? input.cropW : 0.68,
    cropH: Number.isFinite(input.cropH) ? input.cropH : 0.5,
  };
}

export async function savePatternPhotoCandidate(candidate: PatternPhotoCandidate) {
  const normalized = normalizeCandidate(candidate);
  await prisma.patternPhotoCandidate.upsert({
    where: { id: normalized.id },
    update: normalized,
    create: normalized,
  });
}

export async function getPatternPhotoCandidates() {
  const rows = await prisma.patternPhotoCandidate.findMany({
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) =>
    normalizeCandidate({
      ...row,
      createdAt: row.createdAt.toISOString(),
      previewImageUrl: row.previewImageUrl ?? undefined,
      publishedPatternId: row.publishedPatternId ?? undefined,
      mode: row.mode === "layout" ? "layout" : "tile",
    }),
  );
}

export async function getPatternPhotoCandidateById(id: string) {
  const row = await prisma.patternPhotoCandidate.findUnique({ where: { id } });
  if (!row) return null;
  return normalizeCandidate({
    ...row,
    createdAt: row.createdAt.toISOString(),
    previewImageUrl: row.previewImageUrl ?? undefined,
    publishedPatternId: row.publishedPatternId ?? undefined,
    mode: row.mode === "layout" ? "layout" : "tile",
  });
}

export async function markPatternPhotoCandidatePublished(
  id: string,
  patternId: string,
) {
  await prisma.patternPhotoCandidate.updateMany({
    where: { id },
    data: { publishedPatternId: patternId },
  });
}

export async function deletePatternPhotoCandidate(id: string) {
  const row = await prisma.patternPhotoCandidate.findUnique({ where: { id } });
  if (!row) return null;
  await prisma.patternPhotoCandidate.delete({ where: { id } });
  return normalizeCandidate({
    ...row,
    createdAt: row.createdAt.toISOString(),
    previewImageUrl: row.previewImageUrl ?? undefined,
    publishedPatternId: row.publishedPatternId ?? undefined,
    mode: row.mode === "layout" ? "layout" : "tile",
  });
}

