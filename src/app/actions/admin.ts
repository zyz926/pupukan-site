"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getPatternRenderMetaMap, setPatternRenderMeta } from "@/lib/pattern-render-meta";
import {
  generatePatternAssetsFromPhoto,
  saveUploadLocalProcessed,
  uploadUrlExists,
} from "@/lib/storage";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const MAX_PATTERN_UPLOAD_BYTES = 20 * 1024 * 1024;
const MIN_QUAD_AREA = 0.004;
const MIN_EDGE_LEN_SQ = 0.0004;

type QuadPoint = { x: number; y: number };

export type PatternPreviewPayload = {
  productId: string;
  name: string;
  priceCents: number;
  sourceImageUrl: string;
  tileImageUrl: string;
  layoutImageUrl: string;
};

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    throw new Error("未授权");
  }
}

export async function ensureDefaultProductAction() {
  await requireAdmin();

  const existing = await prisma.product.findFirst({
    where: { slug: "quilt-bed-cover" },
    select: { id: true },
  });
  if (existing) {
    redirect(`/admin/patterns?err=${encodeURIComponent("默认商品已存在，可直接选择")}`);
  }

  await prisma.product.create({
    data: {
      name: "绗缝床盖（默认商品）",
      slug: "quilt-bed-cover",
      description: "用于花型预览生成的默认商品。",
      basePriceCents: 129900,
      published: true,
    },
  });

  revalidatePath("/");
  revalidatePath("/admin/patterns");
  redirect(`/admin/patterns?err=${encodeURIComponent("已创建默认商品，请重新生成预览")}`);
}

export async function uploadPatternAction(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const productId = String(formData.get("productId") ?? "").trim();
  const file = formData.get("file");
  const realFile = formData.get("realFile");

  if (!name || !productId) {
    redirect(
      `/admin/patterns?err=${encodeURIComponent("请填写花型名称并选择商品")}`,
    );
  }
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/admin/patterns?err=${encodeURIComponent("请选择图片文件")}`);
  }
  if (!(realFile instanceof File) || realFile.size === 0) {
    redirect(`/admin/patterns?err=${encodeURIComponent("请上传实物图")}`);
  }
  if (file.size > MAX_PATTERN_UPLOAD_BYTES) {
    redirect(`/admin/patterns?err=${encodeURIComponent("文件不能超过 20MB")}`);
  }
  if (realFile.size > MAX_PATTERN_UPLOAD_BYTES) {
    redirect(`/admin/patterns?err=${encodeURIComponent("实物图不能超过 20MB")}`);
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    redirect(`/admin/patterns?err=${encodeURIComponent("商品不存在")}`);
  }

  const priceYuanRaw = String(formData.get("priceYuan") ?? "").trim();
  const renderScaleRaw = String(formData.get("renderScale") ?? "").trim();
  let priceCents = product.basePriceCents;
  let renderScale = 1;
  if (priceYuanRaw !== "") {
    const n = Number(priceYuanRaw.replace(/,/g, ""));
    if (!Number.isFinite(n) || n < 0) {
      redirect(`/admin/patterns?err=${encodeURIComponent("售价格式不正确")}`);
    }
    priceCents = Math.round(n * 100);
  }
  if (renderScaleRaw !== "") {
    const n = Number(renderScaleRaw.replace(/,/g, ""));
    if (!Number.isFinite(n) || n <= 0) {
      redirect(`/admin/patterns?err=${encodeURIComponent("花型比例格式不正确")}`);
    }
    renderScale = Math.min(2, Math.max(0.4, n));
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const realBuf = Buffer.from(await realFile.arrayBuffer());
  const { imageUrl, thumbUrl } = await saveUploadLocalProcessed(buf, file.name);
  const { imageUrl: realImageUrl } = await saveUploadLocalProcessed(
    realBuf,
    realFile.name,
  );

  const maxSort = await prisma.pattern.aggregate({
    where: { productId },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxSort._max.sortOrder ?? -1) + 1;

  const pattern = await prisma.pattern.create({
    data: {
      productId,
      name,
      imageUrl,
      thumbUrl,
      sortOrder,
    },
  });
  await setPatternRenderMeta(pattern.id, {
    scale: renderScale,
    tileMode: "cover",
    realImageUrl,
  });

  await prisma.sku.create({
    data: {
      productId,
      patternId: pattern.id,
      priceCents,
      stock: 50,
    },
  });

  revalidatePath("/");
  revalidatePath("/admin/patterns");
  redirect("/admin/patterns");
}

export async function generatePatternFromPhotoAction(
  formData: FormData,
): Promise<
  | { ok: true; preview: PatternPreviewPayload }
  | { ok: false; message: string }
> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const productId = String(formData.get("productId") ?? "").trim();
  const file = formData.get("file");
  const priceYuanRaw = String(formData.get("priceYuan") ?? "").trim();
  const p1xRaw = String(formData.get("p1x") ?? "").trim();
  const p1yRaw = String(formData.get("p1y") ?? "").trim();
  const p2xRaw = String(formData.get("p2x") ?? "").trim();
  const p2yRaw = String(formData.get("p2y") ?? "").trim();
  const p3xRaw = String(formData.get("p3x") ?? "").trim();
  const p3yRaw = String(formData.get("p3y") ?? "").trim();
  const p4xRaw = String(formData.get("p4x") ?? "").trim();
  const p4yRaw = String(formData.get("p4y") ?? "").trim();

  if (!name || !productId) {
    return { ok: false, message: "请填写花型名称并选择商品" };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "请选择图片文件" };
  }
  if (file.size > MAX_PATTERN_UPLOAD_BYTES) {
    return { ok: false, message: "文件不能超过 20MB" };
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    return { ok: false, message: "商品不存在" };
  }

  let priceCents = product.basePriceCents;
  const pointsRaw: Array<[string, string]> = [
    [p1xRaw, p1yRaw],
    [p2xRaw, p2yRaw],
    [p3xRaw, p3yRaw],
    [p4xRaw, p4yRaw],
  ];
  const quad = pointsRaw.map(([xRaw, yRaw]) => ({
    x: Number(xRaw),
    y: Number(yRaw),
  })) as QuadPoint[];
  const isFinitePoint = quad.every(
    (p) =>
      Number.isFinite(p.x) &&
      Number.isFinite(p.y) &&
      p.x >= 0 &&
      p.x <= 1 &&
      p.y >= 0 &&
      p.y <= 1,
  );
  if (!isFinitePoint) {
    return { ok: false, message: "请按顺序点选四个有效角点" };
  }

  let area2 = 0;
  let minEdgeLenSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < quad.length; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % quad.length];
    area2 += a.x * b.y - b.x * a.y;
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const d = dx * dx + dy * dy;
    if (d < minEdgeLenSq) minEdgeLenSq = d;
  }
  const area = Math.abs(area2) * 0.5;
  if (area < MIN_QUAD_AREA) {
    return { ok: false, message: "四点区域过小，请重新点选" };
  }
  if (minEdgeLenSq < MIN_EDGE_LEN_SQ) {
    return { ok: false, message: "角点过近，请重新点选四个角" };
  }

  if (priceYuanRaw !== "") {
    const n = Number(priceYuanRaw.replace(/,/g, ""));
    if (!Number.isFinite(n) || n < 0) {
      return { ok: false, message: "售价格式不正确" };
    }
    priceCents = Math.round(n * 100);
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const generated = await generatePatternAssetsFromPhoto(buf, {
      quad,
    });
    return {
      ok: true,
      preview: {
        productId,
        name,
        priceCents,
        sourceImageUrl: generated.sourceImageUrl,
        tileImageUrl: generated.tileImageUrl,
        layoutImageUrl: generated.layoutImageUrl,
      },
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "未知错误";
    console.error("generatePatternFromPhotoAction failed", {
      fileName: file.name,
      productId,
      name,
      quad,
      message,
    });
    return { ok: false, message: `实拍图生成失败：${message}` };
  }
}

export async function publishPatternPreviewAction(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const sourceImageUrl = String(formData.get("sourceImageUrl") ?? "").trim();
  const tileImageUrl = String(formData.get("tileImageUrl") ?? "").trim();
  const layoutImageUrl = String(formData.get("layoutImageUrl") ?? "").trim();
  const priceCentsRaw = String(formData.get("priceCents") ?? "").trim();
  const modeRaw = String(formData.get("mode") ?? "tile").trim();
  const scaleRaw = String(formData.get("scale") ?? "1").trim();
  const offsetXRaw = String(formData.get("offsetX") ?? "0").trim();
  const offsetYRaw = String(formData.get("offsetY") ?? "0").trim();
  if (!productId || !name || !sourceImageUrl || !tileImageUrl || !layoutImageUrl) {
    redirect(`/admin/patterns?err=${encodeURIComponent("预览参数不完整，请重新生成预览")}`);
  }
  const priceCents = Number(priceCentsRaw);
  if (!Number.isFinite(priceCents) || priceCents < 0) {
    redirect(`/admin/patterns?err=${encodeURIComponent("预览价格参数不正确")}`);
  }
  const mode = modeRaw === "layout" ? "layout" : "tile";
  const scale = Math.min(2, Math.max(0.4, Number(scaleRaw) || 1));
  const offsetX = Number(offsetXRaw) || 0;
  const offsetY = Number(offsetYRaw) || 0;

  const maxSort = await prisma.pattern.aggregate({
    where: { productId },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxSort._max.sortOrder ?? -1) + 1;
  const imageUrl =
    mode === "layout" ? layoutImageUrl : tileImageUrl;
  const realImageUrl = sourceImageUrl;
  if (!realImageUrl) {
    redirect(`/admin/patterns?err=${encodeURIComponent("预览缺少实物图，无法发布")}`);
  }
  const pattern = await prisma.pattern.create({
    data: {
      productId,
      name,
      imageUrl,
      thumbUrl: layoutImageUrl,
      sortOrder,
    },
  });
  await prisma.sku.create({
    data: {
      productId,
      patternId: pattern.id,
      priceCents: Math.round(priceCents),
      stock: 50,
    },
  });
  await setPatternRenderMeta(pattern.id, {
    scale,
    offsetX,
    offsetY,
    rotationDeg: 0,
    tileMode: mode,
    quiltStrength: "medium",
    tileImageUrl,
    layoutImageUrl,
    realImageUrl,
  });
  revalidatePath("/");
  revalidatePath("/admin/patterns");
  redirect("/admin/patterns");
}

export async function deletePatternFormAction(formData: FormData) {
  await requireAdmin();
  const patternId = String(formData.get("patternId") ?? "").trim();
  if (!patternId) return;

  const pattern = await prisma.pattern.findUnique({
    where: { id: patternId },
    include: { skus: true },
  });
  if (!pattern) return;

  const skuIds = pattern.skus.map((s) => s.id);
  const used = await prisma.orderItem.count({
    where: { skuId: { in: skuIds } },
  });
  if (used > 0) return;

  await prisma.sku.deleteMany({ where: { patternId } });
  await prisma.patternEvent.deleteMany({ where: { patternId } });
  await prisma.pattern.delete({ where: { id: patternId } });

  revalidatePath("/");
  revalidatePath("/admin/patterns");
}

export async function updatePatternImageFileAction(formData: FormData) {
  await requireAdmin();
  const MAX_REPLACE_IMAGE_BYTES = 10 * 1024 * 1024;
  const patternId = String(formData.get("patternId") ?? "").trim();
  const kind = String(formData.get("kind") ?? "").trim();
  const file = formData.get("file");
  if (!patternId || !(file instanceof File) || file.size === 0) return;
  if (file.size > MAX_REPLACE_IMAGE_BYTES) {
    redirect(`/admin/patterns?err=${encodeURIComponent("图片不能超过 10MB")}`);
  }

  const pattern = await prisma.pattern.findUnique({ where: { id: patternId } });
  if (!pattern) {
    redirect(`/admin/patterns?err=${encodeURIComponent("花型不存在")}`);
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const { imageUrl, thumbUrl } = await saveUploadLocalProcessed(buf, file.name);

  if (kind === "pattern") {
    await prisma.pattern.update({
      where: { id: patternId },
      data: { imageUrl, thumbUrl },
    });
  } else if (kind === "real") {
    const current = (await getPatternRenderMetaMap([patternId]))[patternId];
    await setPatternRenderMeta(patternId, {
      scale: current?.scale ?? 1,
      offsetX: current?.offsetX ?? 0,
      offsetY: current?.offsetY ?? 0,
      rotationDeg: current?.rotationDeg ?? 0,
      tileMode: current?.tileMode ?? "cover",
      quiltStrength: current?.quiltStrength ?? "medium",
      tileImageUrl: current?.tileImageUrl,
      layoutImageUrl: current?.layoutImageUrl,
      realImageUrl: imageUrl,
    });
  } else {
    redirect(`/admin/patterns?err=${encodeURIComponent("未知图片类型")}`);
  }

  revalidatePath("/");
  revalidatePath("/admin/patterns");
}

export async function updatePatternRenderMetaFormAction(formData: FormData) {
  await requireAdmin();
  const patternId = String(formData.get("patternId") ?? "").trim();
  if (!patternId) {
    redirect("/admin/patterns?err=" + encodeURIComponent("缺少花型 ID"));
  }
  const scale = Math.min(2, Math.max(0.4, Number(formData.get("scale")) || 1));
  const offsetX = Number(formData.get("offsetX")) || 0;
  const offsetY = Number(formData.get("offsetY")) || 0;
  const rotationDeg = Number(formData.get("rotationDeg")) || 0;
  const modeRaw = String(formData.get("tileMode") ?? "cover").trim();
  const tileMode =
    modeRaw === "tile" || modeRaw === "layout" ? modeRaw : "cover";
  const qsRaw = String(formData.get("quiltStrength") ?? "medium").trim();
  const quiltStrength =
    qsRaw === "light" || qsRaw === "strong" || qsRaw === "medium"
      ? qsRaw
      : "medium";

  const current = (await getPatternRenderMetaMap([patternId]))[patternId];
  await setPatternRenderMeta(patternId, {
    scale,
    offsetX,
    offsetY,
    rotationDeg,
    tileMode,
    quiltStrength,
    tileImageUrl: current?.tileImageUrl,
    layoutImageUrl: current?.layoutImageUrl,
    realImageUrl: current?.realImageUrl,
  });
  revalidatePath("/");
  revalidatePath("/admin/patterns");
  revalidatePath(`/admin/patterns/${patternId}/render`);
}

export async function auditPatternAssetsAction() {
  await requireAdmin();
  const patterns = await prisma.pattern.findMany({
    select: { id: true, imageUrl: true, thumbUrl: true },
  });
  const metaMap = await getPatternRenderMetaMap(patterns.map((p) => p.id));

  let fixedPatternRows = 0;
  let fixedMetaRows = 0;

  for (const p of patterns) {
    const imageOk = await uploadUrlExists(p.imageUrl);
    const thumbOk = await uploadUrlExists(p.thumbUrl ?? undefined);

    if (!imageOk && thumbOk && p.thumbUrl) {
      await prisma.pattern.update({
        where: { id: p.id },
        data: { imageUrl: p.thumbUrl },
      });
      fixedPatternRows += 1;
    } else if (!thumbOk && imageOk) {
      await prisma.pattern.update({
        where: { id: p.id },
        data: { thumbUrl: p.imageUrl },
      });
      fixedPatternRows += 1;
    }

    const meta = metaMap[p.id];
    const tileOk = await uploadUrlExists(meta?.tileImageUrl);
    const layoutOk = await uploadUrlExists(meta?.layoutImageUrl);
    if (!tileOk || !layoutOk) {
      await setPatternRenderMeta(p.id, {
        scale: meta?.scale ?? 1,
        offsetX: meta?.offsetX ?? 0,
        offsetY: meta?.offsetY ?? 0,
        rotationDeg: meta?.rotationDeg ?? 0,
        tileMode: "cover",
        quiltStrength: meta?.quiltStrength ?? "medium",
        tileImageUrl: tileOk ? meta?.tileImageUrl : undefined,
        layoutImageUrl: layoutOk ? meta?.layoutImageUrl : undefined,
      });
      fixedMetaRows += 1;
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/patterns");
  redirect(
    `/admin/patterns?err=${encodeURIComponent(
      `体检完成：修复花型${fixedPatternRows}项，修复贴图元数据${fixedMetaRows}项`,
    )}`,
  );
}
