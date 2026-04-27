"use client";

import { useMemo, useRef, useState } from "react";
import { generatePatternFromPhotoAction } from "@/app/actions/admin";
import { PatternPreviewPublisher } from "@/components/admin/PatternPreviewPublisher";

type ProductOption = { id: string; name: string };

type PhotoGenerateCropFormProps = {
  products: ProductOption[];
  defaultProductId: string;
};

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

type Point = { x: number; y: number };

const CORNER_LABELS = ["左上", "右上", "右下", "左下"] as const;

export function PhotoGenerateCropForm({
  products,
  defaultProductId,
}: PhotoGenerateCropFormProps) {
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [points, setPoints] = useState<Point[]>([]);
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [clientErr, setClientErr] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [previewData, setPreviewData] = useState<{
    productId: string;
    name: string;
    priceCents: number;
    sourceImageUrl: string;
    tileImageUrl: string;
    layoutImageUrl: string;
  } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const canSubmit = points.length === 4;

  const clickToImagePoint = (clientX: number, clientY: number) => {
    const el = boxRef.current;
    const s = imgSize;
    if (!el || !s) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || s.w <= 0 || s.h <= 0) return null;

    const scale = Math.min(r.width / s.w, r.height / s.h);
    const drawW = s.w * scale;
    const drawH = s.h * scale;
    const padX = (r.width - drawW) / 2;
    const padY = (r.height - drawH) / 2;

    const localX = clientX - r.left;
    const localY = clientY - r.top;
    if (
      localX < padX ||
      localX > padX + drawW ||
      localY < padY ||
      localY > padY + drawH
    ) {
      return null;
    }
    const x = clamp01((localX - padX) / drawW);
    const y = clamp01((localY - padY) / drawH);
    return { x, y };
  };

  const pointsSvg = useMemo(() => {
    if (points.length < 2) return "";
    return points.map((p) => `${p.x * 100},${p.y * 100}`).join(" ");
  }, [points]);

  const polygonArea = (arr: Point[]) => {
    if (arr.length !== 4) return 0;
    let s = 0;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      const b = arr[(i + 1) % arr.length];
      s += a.x * b.y - b.x * a.y;
    }
    return Math.abs(s) * 0.5;
  };

  const minEdgeLenSq = (arr: Point[]) => {
    if (arr.length !== 4) return 0;
    let min = Number.POSITIVE_INFINITY;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      const b = arr[(i + 1) % arr.length];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d = dx * dx + dy * dy;
      if (d < min) min = d;
    }
    return Number.isFinite(min) ? min : 0;
  };

  return (
    <div className="mt-4 space-y-4">
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
        e.preventDefault();
          const formEl = e.currentTarget;
          if (!formEl.reportValidity()) {
            setClientErr("请先完整填写表单并上传实拍图。");
            return;
          }
        if (points.length !== 4) {
          setClientErr("请先按顺序点选四个角（左上→右上→右下→左下）。");
          return;
        }
        if (polygonArea(points) < 0.004) {
          setClientErr("选区太小，请重新点选更大的床盖区域。");
          return;
        }
        if (minEdgeLenSq(points) < 0.0004) {
          setClientErr("有两个角点距离过近，请重新点选。");
          return;
        }
        setClientErr("");
        const formData = new FormData(formEl);
          setSubmitting(true);
          try {
            const res = await generatePatternFromPhotoAction(formData);
            if (!res.ok) {
              setPreviewData(null);
              setClientErr(res.message);
              return;
            }
            setPreviewData(res.preview);
          } catch (error) {
            setPreviewData(null);
            setClientErr(
              error instanceof Error
                ? `生成预览失败：${error.message}`
                : "生成预览失败，请重试",
            );
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4 lg:max-w-sm">
          <div>
            <label className="text-sm text-zinc-700">所属商品</label>
            <select
              name="productId"
              required
              defaultValue={defaultProductId}
              className="mt-1 w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-zinc-700">花型名称</label>
            <input
              name="name"
              required
              className="mt-1 w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-700">售价（元）</label>
            <input
              name="priceYuan"
              type="number"
              min={0}
              step="0.01"
              className="mt-1 w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-700">实拍图（≤20MB）</label>
            <input
              name="file"
              type="file"
              accept="image/*"
              required
              className="mt-1 block w-full text-sm"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                if (!f) return;
                const url = URL.createObjectURL(f);
                setPreviewUrl(url);
                setPreviewData(null);
                setPoints([]);
                setClientErr("");
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded border border-zinc-300 px-2 py-1 text-xs"
              onClick={() => {
                setPoints([]);
                setPreviewData(null);
                setClientErr("");
              }}
            >
              重新点选
            </button>
            <button
              type="submit"
              disabled={!canSubmit || submitting}
              className="rounded bg-emerald-700 px-2 py-1 text-xs font-medium text-white disabled:opacity-60"
            >
              {submitting ? "生成中…" : "生成预览"}
            </button>
          </div>
          {clientErr ? <p className="text-sm text-red-600">{clientErr}</p> : null}
        </div>

        <div className="lg:col-span-8">
          {previewUrl ? (
            <div className="space-y-2">
              <p className="text-xs text-zinc-500">
                按顺序点四个角：左上 → 右上 → 右下 → 左下（支持斜拍）
              </p>
              <div
                ref={boxRef}
                className="relative h-[clamp(260px,52vh,560px)] w-full overflow-hidden rounded border border-zinc-300 bg-zinc-100"
                onClick={(e) => {
                  if (points.length >= 4) return;
                  const p = clickToImagePoint(e.clientX, e.clientY);
                  if (!p) return;
                  setPoints((prev) => [...prev, p]);
                  setClientErr("");
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt=""
                  className="h-full w-full object-contain"
                  onLoad={(e) => {
                    const n = e.currentTarget;
                    setImgSize({ w: n.naturalWidth || 1, h: n.naturalHeight || 1 });
                  }}
                />
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {points.length >= 2 ? (
                    <polyline
                      points={pointsSvg}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="0.5"
                    />
                  ) : null}
                  {points.length === 4 ? (
                    <polygon
                      points={pointsSvg}
                      fill="rgba(16,185,129,0.2)"
                      stroke="#10b981"
                      strokeWidth="0.5"
                    />
                  ) : null}
                  {points.map((p, i) => (
                    <g key={`pt-${i}`}>
                      <circle cx={p.x * 100} cy={p.y * 100} r="1.1" fill="#059669" />
                      <text
                        x={p.x * 100 + 1.2}
                        y={p.y * 100 - 1.2}
                        fontSize="3"
                        fill="#065f46"
                      >
                        {i + 1}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <p className="text-xs text-zinc-500">
                当前进度：{points.length}/4（下一点：{CORNER_LABELS[Math.min(points.length, 3)]}）
              </p>
            </div>
          ) : (
            <div className="flex h-[clamp(260px,52vh,560px)] items-center justify-center rounded border border-dashed border-zinc-300 bg-zinc-50 text-xs text-zinc-400">
              上传图片后在此预览并点选四角
            </div>
          )}
        </div>
        </div>

        <input type="hidden" name="p1x" value={points[0]?.x ?? ""} />
        <input type="hidden" name="p1y" value={points[0]?.y ?? ""} />
        <input type="hidden" name="p2x" value={points[1]?.x ?? ""} />
        <input type="hidden" name="p2y" value={points[1]?.y ?? ""} />
        <input type="hidden" name="p3x" value={points[2]?.x ?? ""} />
        <input type="hidden" name="p3y" value={points[2]?.y ?? ""} />
        <input type="hidden" name="p4x" value={points[3]?.x ?? ""} />
        <input type="hidden" name="p4y" value={points[3]?.y ?? ""} />
      </form>
      {previewData ? (
        <PatternPreviewPublisher
          productId={previewData.productId}
          name={previewData.name}
          priceCents={previewData.priceCents}
          sourceImageUrl={previewData.sourceImageUrl}
          tileImageUrl={previewData.tileImageUrl}
          layoutImageUrl={previewData.layoutImageUrl}
        />
      ) : null}
    </div>
  );
}

