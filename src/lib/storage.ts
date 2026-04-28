import { randomBytes } from "crypto";
import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { writeFile, mkdir, unlink, access } from "fs/promises";
import path from "path";
import sharp from "sharp";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const LOCAL_UPLOAD_PREFIX = "/uploads/";

type StorageConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
};

let cachedStorageConfig: StorageConfig | null | undefined;
let cachedS3Client: S3Client | null | undefined;

function getStorageConfig(): StorageConfig | null {
  if (cachedStorageConfig !== undefined) return cachedStorageConfig;
  const endpoint = process.env.S3_ENDPOINT?.trim() ?? "";
  const region = process.env.S3_REGION?.trim() || "auto";
  const bucket = process.env.S3_BUCKET?.trim() ?? "";
  const accessKeyId = process.env.S3_ACCESS_KEY?.trim() ?? "";
  const secretAccessKey = process.env.S3_SECRET_KEY?.trim() ?? "";
  const publicBaseUrl = process.env.S3_PUBLIC_BASE_URL?.trim() ?? "";
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBaseUrl) {
    cachedStorageConfig = null;
    return null;
  }
  cachedStorageConfig = {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    publicBaseUrl: publicBaseUrl.replace(/\/+$/, ""),
  };
  return cachedStorageConfig;
}

function getS3Client() {
  if (cachedS3Client !== undefined) return cachedS3Client;
  const cfg = getStorageConfig();
  if (!cfg) {
    cachedS3Client = null;
    return null;
  }
  cachedS3Client = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
    forcePathStyle: true,
  });
  return cachedS3Client;
}

function getUploadKey(filename: string) {
  return `uploads/${filename}`;
}

function urlToUploadPath(url?: string | null) {
  if (!url || typeof url !== "string") return null;
  if (!url.startsWith(LOCAL_UPLOAD_PREFIX)) return null;
  const rel = url.slice(LOCAL_UPLOAD_PREFIX.length);
  return path.join(UPLOAD_DIR, rel);
}

function urlToStorageKey(url?: string | null) {
  if (!url || typeof url !== "string") return null;
  if (url.startsWith(LOCAL_UPLOAD_PREFIX)) {
    const rel = url.slice(LOCAL_UPLOAD_PREFIX.length).replace(/^\/+/, "");
    return rel ? `uploads/${rel}` : null;
  }
  const cfg = getStorageConfig();
  if (!cfg) return null;
  if (!url.startsWith(`${cfg.publicBaseUrl}/`)) return null;
  return url.slice(cfg.publicBaseUrl.length + 1);
}

function buildPublicUrl(filename: string) {
  const cfg = getStorageConfig();
  if (!cfg) return `${LOCAL_UPLOAD_PREFIX}${filename}`;
  return `${cfg.publicBaseUrl}/${getUploadKey(filename)}`;
}

async function saveManagedUpload(
  bytes: Buffer,
  filename: string,
  contentType = "image/webp",
) {
  const key = getUploadKey(filename);
  const client = getS3Client();
  const cfg = getStorageConfig();
  if (client && cfg) {
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: bytes,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return `${cfg.publicBaseUrl}/${key}`;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("生产环境必须配置 S3_* 对象存储变量");
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), bytes);
  return `${LOCAL_UPLOAD_PREFIX}${filename}`;
}

export async function deleteUploadIfExists(url?: string | null) {
  const key = urlToStorageKey(url);
  const client = getS3Client();
  const cfg = getStorageConfig();
  if (key && client && cfg) {
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
        }),
      );
    } catch {
      // ignore missing files
    }
    return;
  }
  const full = urlToUploadPath(url);
  if (!full) return;
  try {
    await unlink(full);
  } catch {
    // ignore missing files
  }
}

function buildSeamlessTileFromRaw(
  src: Uint8Array,
  width: number,
  height: number,
  channels: number,
) {
  const out = new Uint8Array(src);
  const band = Math.max(24, Math.floor(Math.min(width, height) * 0.08));
  const idx = (x: number, y: number, c: number) => (y * width + x) * channels + c;

  // 左右边缘对齐：边界像素直接趋同，向内逐渐过渡
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < band; x++) {
      const t = x / Math.max(1, band - 1);
      const lx = x;
      const rx = width - 1 - x;
      for (let c = 0; c < Math.min(3, channels); c++) {
        const lv = src[idx(lx, y, c)];
        const rv = src[idx(rx, y, c)];
        const avg = (lv + rv) * 0.5;
        out[idx(lx, y, c)] = Math.round(avg * (1 - t) + lv * t);
        out[idx(rx, y, c)] = Math.round(avg * (1 - t) + rv * t);
      }
      if (channels === 4) {
        out[idx(lx, y, 3)] = src[idx(lx, y, 3)];
        out[idx(rx, y, 3)] = src[idx(rx, y, 3)];
      }
    }
  }

  // 上下边缘对齐：同理
  for (let y = 0; y < band; y++) {
    const t = y / Math.max(1, band - 1);
    const ty = y;
    const by = height - 1 - y;
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < Math.min(3, channels); c++) {
        const tv = out[idx(x, ty, c)];
        const bv = out[idx(x, by, c)];
        const avg = (tv + bv) * 0.5;
        out[idx(x, ty, c)] = Math.round(avg * (1 - t) + tv * t);
        out[idx(x, by, c)] = Math.round(avg * (1 - t) + bv * t);
      }
      if (channels === 4) {
        out[idx(x, ty, 3)] = src[idx(x, ty, 3)];
        out[idx(x, by, 3)] = src[idx(x, by, 3)];
      }
    }
  }
  return out;
}

type QuadPoint = { x: number; y: number };
type RawImage = { data: Uint8Array; width: number; height: number; channels: number };

function clampByte(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function applyQuiltEmbossToRaw(src: RawImage, strength = 0.26): Uint8Array {
  const out = new Uint8Array(src.data);
  const { width, height, channels } = src;
  const idx = (x: number, y: number, c: number) => (y * width + x) * channels + c;
  const gap = Math.max(18, Math.floor(Math.min(width, height) * 0.035));
  const band = Math.max(1, Math.floor(gap * 0.095));
  const amp = 16 * strength;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const diagA = Math.abs((x + y) % gap - gap * 0.5) <= band;
      const diagB = Math.abs(((x - y) % gap + gap) % gap - gap * 0.5) <= band;
      if (!diagA && !diagB) continue;
      const shade = diagA && diagB ? amp * 1.35 : amp;
      for (let c = 0; c < Math.min(3, channels); c++) {
        const base = src.data[idx(x, y, c)];
        out[idx(x, y, c)] = clampByte(base - shade);
      }
    }
  }

  return out;
}

function estimateTargetSize(points: QuadPoint[]) {
  const dist = (a: QuadPoint, b: QuadPoint) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  };
  // points: TL, TR, BR, BL
  const top = dist(points[0], points[1]);
  const right = dist(points[1], points[2]);
  const bottom = dist(points[2], points[3]);
  const left = dist(points[3], points[0]);
  const w = Math.max(128, Math.round((top + bottom) * 0.5));
  const h = Math.max(128, Math.round((left + right) * 0.5));
  return { w, h };
}

function solveLinear8x8(a: number[][], b: number[]) {
  const n = 8;
  const aug = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivot][col])) pivot = r;
    }
    if (Math.abs(aug[pivot][col]) < 1e-10) {
      throw new Error("图片变换失败：角点无效，请按顺序重新点选");
    }
    if (pivot !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivot];
      aug[pivot] = tmp;
    }
    const base = aug[col][col];
    for (let c = col; c <= n; c++) aug[col][c] /= base;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }
  return aug.map((row) => row[n]);
}

function buildHomographyFromUnitToQuad(quad: QuadPoint[]) {
  // [u,v,1] -> [x,y,1]
  const src = [
    { u: 0, v: 0, x: quad[0].x, y: quad[0].y },
    { u: 1, v: 0, x: quad[1].x, y: quad[1].y },
    { u: 1, v: 1, x: quad[2].x, y: quad[2].y },
    { u: 0, v: 1, x: quad[3].x, y: quad[3].y },
  ];
  const a: number[][] = [];
  const b: number[] = [];
  for (const p of src) {
    const { u, v, x, y } = p;
    a.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
    b.push(x);
    a.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(y);
  }
  const s = solveLinear8x8(a, b);
  // h33 = 1
  return {
    h11: s[0],
    h12: s[1],
    h13: s[2],
    h21: s[3],
    h22: s[4],
    h23: s[5],
    h31: s[6],
    h32: s[7],
  };
}

function warpQuadToRectRaw(
  src: Uint8Array,
  srcW: number,
  srcH: number,
  channels: number,
  quadPx: QuadPoint[],
) {
  const { w: dstW, h: dstH } = estimateTargetSize(quadPx);
  const out = new Uint8Array(dstW * dstH * channels);
  const h = buildHomographyFromUnitToQuad(quadPx);

  const get = (x: number, y: number, c: number) =>
    src[(y * srcW + x) * channels + c];

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const u = dstW <= 1 ? 0 : x / (dstW - 1);
      const v = dstH <= 1 ? 0 : y / (dstH - 1);
      const den = h.h31 * u + h.h32 * v + 1;
      if (Math.abs(den) < 1e-8) continue;
      const sx = (h.h11 * u + h.h12 * v + h.h13) / den;
      const sy = (h.h21 * u + h.h22 * v + h.h23) / den;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = Math.min(srcW - 1, x0 + 1);
      const y1 = Math.min(srcH - 1, y0 + 1);
      const fx = sx - x0;
      const fy = sy - y0;
      const cx0 = Math.max(0, Math.min(srcW - 1, x0));
      const cy0 = Math.max(0, Math.min(srcH - 1, y0));
      for (let c = 0; c < channels; c++) {
        const p00 = get(cx0, cy0, c);
        const p10 = get(x1, cy0, c);
        const p01 = get(cx0, y1, c);
        const p11 = get(x1, y1, c);
        const top = p00 * (1 - fx) + p10 * fx;
        const bot = p01 * (1 - fx) + p11 * fx;
        out[(y * dstW + x) * channels + c] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  }
  return { data: out, width: dstW, height: dstH, channels };
}

/** 本地保存上传文件，返回站点内路径如 /uploads/xxx.webp */
export async function saveUploadLocal(
  bytes: Buffer,
  originalName: string,
): Promise<string> {
  const ext = path.extname(originalName).slice(0, 8) || ".bin";
  const safe =
    randomBytes(8).toString("hex") + (ext.match(/^\.\w+$/) ? ext : ".bin");
  return saveManagedUpload(bytes, safe, "application/octet-stream");
}

/**
 * 上传后预处理链（本地版）：
 * - 保存原图
 * - 生成独立的预览资源（当前先复用字节，后续可接入压缩/缩放）
 */
export async function saveUploadLocalProcessed(
  bytes: Buffer,
  originalName: string,
): Promise<{ imageUrl: string; thumbUrl: string }> {
  const hint = path
    .basename(originalName)
    .replace(/[^\w.-]/g, "")
    .slice(0, 24);
  const token = randomBytes(8).toString("hex");
  const prefix = hint ? `${token}_${hint}` : token;
  const imageName = `${prefix}.webp`;
  const thumbName = `${prefix}_preview.webp`;

  // 主图：保留更多细节（最高 4.8K）
  const processedMain = await sharp(bytes)
    .rotate()
    .resize({ width: 4864, height: 4864, fit: "inside", withoutEnlargement: true })
    .sharpen(0.6, 1, 2)
    .webp({ quality: 95, effort: 5 })
    .toBuffer();

  // 预览图：2.5K 级资源，保持细节与加载平衡
  const processedPreview = await sharp(bytes)
    .rotate()
    .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
    .sharpen(0.45, 1, 1.5)
    .webp({ quality: 91, effort: 4 })
    .toBuffer();

  await saveManagedUpload(processedMain, imageName);
  await saveManagedUpload(processedPreview, thumbName);
  return {
    imageUrl: buildPublicUrl(imageName),
    thumbUrl: buildPublicUrl(thumbName),
  };
}

export async function generatePatternAssetsFromPhoto(
  bytes: Buffer,
  options?: {
    quad?: QuadPoint[];
  },
): Promise<{
  sourceImageUrl: string;
  tileImageUrl: string;
  layoutImageUrl: string;
  previewImageUrl: string;
}> {
  const token = randomBytes(8).toString("hex");
  const sourceName = `${token}_source.webp`;
  const tileName = `${token}_tile.webp`;
  const layoutName = `${token}_layout.webp`;
  const previewName = `${token}_preview.webp`;

  const source = await sharp(bytes)
    .rotate()
    .resize({
      width: 4096,
      height: 4096,
      fit: "inside",
      withoutEnlargement: true,
    })
    .sharpen(0.55, 1, 2)
    .webp({ quality: 95, effort: 5 })
    .toBuffer();

  const sourceMeta = await sharp(source).metadata();
  const sourceW = sourceMeta.width ?? 1024;
  const sourceH = sourceMeta.height ?? 1024;
  const quadNorm = options?.quad;
  if (!quadNorm || quadNorm.length !== 4) {
    throw new Error("参数错误：缺少四点角标");
  }
  const quadPx = quadNorm.map((p) => ({
    x: Math.max(0, Math.min(sourceW - 1, p.x * sourceW)),
    y: Math.max(0, Math.min(sourceH - 1, p.y * sourceH)),
  }));

  const rawSource = await sharp(source).raw().toBuffer({ resolveWithObject: true });
  const warped = warpQuadToRectRaw(
    rawSource.data,
    rawSource.info.width,
    rawSource.info.height,
    rawSource.info.channels,
    quadPx,
  );
  const coverRegion = await sharp(warped.data, {
    raw: {
      width: warped.width,
      height: warped.height,
      channels: warped.channels as import("sharp").Channels,
    },
  })
    .webp({ quality: 92 })
    .toBuffer();

  const coverMeta = await sharp(coverRegion).metadata();
  const side = Math.max(
    256,
    Math.min(coverMeta.width ?? 1024, coverMeta.height ?? 1024),
  );
  const left = Math.max(0, Math.floor(((coverMeta.width ?? side) - side) / 2));
  const top = Math.max(0, Math.floor(((coverMeta.height ?? side) - side) / 2));

  const tileBase = await sharp(coverRegion)
    .extract({ left, top, width: side, height: side })
    .resize({ width: 3072, height: 3072, fit: "cover" })
    .sharpen(0.5, 1, 1.6)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const seamlessRaw = buildSeamlessTileFromRaw(
    tileBase.data,
    tileBase.info.width,
    tileBase.info.height,
    tileBase.info.channels,
  );
  const tile = await sharp(seamlessRaw, {
    raw: {
      width: tileBase.info.width,
      height: tileBase.info.height,
      channels: tileBase.info.channels,
    },
  })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const tileQuiltedRaw = applyQuiltEmbossToRaw({
    data: tile.data,
    width: tile.info.width,
    height: tile.info.height,
    channels: tile.info.channels,
  });
  const tileOut = await sharp(tileQuiltedRaw, {
    raw: {
      width: tile.info.width,
      height: tile.info.height,
      channels: tile.info.channels,
    },
  })
    .webp({ quality: 93, effort: 5 })
    .toBuffer();

  const layoutBase = await sharp(coverRegion)
    .resize({ width: 2048, height: 2816, fit: "cover", position: "centre" })
    .sharpen(0.4, 1, 1.3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const layoutQuiltedRaw = applyQuiltEmbossToRaw({
    data: layoutBase.data,
    width: layoutBase.info.width,
    height: layoutBase.info.height,
    channels: layoutBase.info.channels,
  });
  const layout = await sharp(layoutQuiltedRaw, {
    raw: {
      width: layoutBase.info.width,
      height: layoutBase.info.height,
      channels: layoutBase.info.channels,
    },
  })
    .webp({ quality: 92, effort: 5 })
    .toBuffer();
  const preview = await sharp(layout)
    .resize({ width: 1280, height: 1760, fit: "cover", position: "centre" })
    .webp({ quality: 90, effort: 4 })
    .toBuffer();

  await saveManagedUpload(source, sourceName);
  await saveManagedUpload(tileOut, tileName);
  await saveManagedUpload(layout, layoutName);
  await saveManagedUpload(preview, previewName);

  return {
    sourceImageUrl: buildPublicUrl(sourceName),
    tileImageUrl: buildPublicUrl(tileName),
    layoutImageUrl: buildPublicUrl(layoutName),
    previewImageUrl: buildPublicUrl(previewName),
  };
}

export async function uploadUrlExists(url?: string | null) {
  if (!url) return false;
  // 外部可访问链接（CDN/对象存储公网域名）默认视为可用，避免阻断展示链路。
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return true;
  }
  const key = urlToStorageKey(url);
  const client = getS3Client();
  const cfg = getStorageConfig();
  if (key && client && cfg) {
    try {
      await client.send(
        new HeadObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }
  const full = urlToUploadPath(url);
  if (!full) return false;
  try {
    await access(full);
    return true;
  } catch {
    return false;
  }
}

/**
 * 预留：S3/OSS 预签名上传。未配置环境变量时返回 null，走本地 saveUploadLocal。
 */
export function getPresignedUploadUrlIfConfigured(mime: string): null | {
  url: string;
  publicUrl: string;
} {
  void mime;
  const endpoint = process.env.S3_ENDPOINT;
  if (!endpoint) return null;
  return null;
}
