"use client";

import { useState } from "react";
import { publishPatternPreviewAction } from "@/app/actions/admin";
import { Candidate3DPreview } from "@/components/admin/Candidate3DPreview";

type PatternPreviewPublisherProps = {
  productId: string;
  name: string;
  priceCents: number;
  sourceImageUrl: string;
  tileImageUrl: string;
  layoutImageUrl: string;
};

const SCALE_LEVEL_MAP = {
  large: 0.9,
  medium: 1.15,
  small: 1.45,
} as const;

export function PatternPreviewPublisher({
  productId,
  name,
  priceCents,
  sourceImageUrl,
  tileImageUrl,
  layoutImageUrl,
}: PatternPreviewPublisherProps) {
  const [modeValue, setModeValue] = useState<"tile" | "layout">("tile");
  const [scaleLevel, setScaleLevel] = useState<"large" | "medium" | "small">(
    "medium",
  );
  const [offsetXValue, setOffsetXValue] = useState(0);
  const [offsetYValue, setOffsetYValue] = useState(0);

  const textureSrc = modeValue === "layout" ? layoutImageUrl : tileImageUrl;
  const previewScale = SCALE_LEVEL_MAP[scaleLevel];
  const nudge = 0.05;

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
      <p className="text-xs text-zinc-600">
        第二步：预览并调节（大=更稀疏，中=默认，小=更密集）
      </p>
      <Candidate3DPreview
        textureSrc={textureSrc}
        mode={modeValue}
        scale={previewScale}
        offsetX={offsetXValue}
        offsetY={offsetYValue}
        rotationDeg={0}
        quiltStrength="medium"
      />
      <form action={publishPatternPreviewAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="priceCents" value={priceCents} />
        <input type="hidden" name="sourceImageUrl" value={sourceImageUrl} />
        <input type="hidden" name="tileImageUrl" value={tileImageUrl} />
        <input type="hidden" name="layoutImageUrl" value={layoutImageUrl} />
        <input type="hidden" name="scale" value={previewScale} />
        <input type="hidden" name="offsetX" value={offsetXValue} />
        <input type="hidden" name="offsetY" value={offsetYValue} />

        <select
          name="mode"
          value={modeValue}
          onChange={(e) => setModeValue(e.target.value === "layout" ? "layout" : "tile")}
          className="rounded border border-zinc-300 px-2 py-1 text-xs"
        >
          <option value="tile">平铺纹样</option>
          <option value="layout">整床布局</option>
        </select>

        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-500">密度</span>
          <button type="button" onClick={() => setScaleLevel("large")} className={`rounded border px-2 py-1 text-xs ${scaleLevel === "large" ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}>大</button>
          <button type="button" onClick={() => setScaleLevel("medium")} className={`rounded border px-2 py-1 text-xs ${scaleLevel === "medium" ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}>中</button>
          <button type="button" onClick={() => setScaleLevel("small")} className={`rounded border px-2 py-1 text-xs ${scaleLevel === "small" ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300"}`}>小</button>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-xs text-zinc-500">位置</span>
          <button type="button" onClick={() => setOffsetYValue((v) => v + nudge)} className="rounded border border-zinc-300 px-2 py-1 text-xs">上</button>
          <button type="button" onClick={() => setOffsetYValue((v) => v - nudge)} className="rounded border border-zinc-300 px-2 py-1 text-xs">下</button>
          <button type="button" onClick={() => setOffsetXValue((v) => v - nudge)} className="rounded border border-zinc-300 px-2 py-1 text-xs">左</button>
          <button type="button" onClick={() => setOffsetXValue((v) => v + nudge)} className="rounded border border-zinc-300 px-2 py-1 text-xs">右</button>
        </div>

        <button type="submit" className="rounded bg-zinc-900 px-3 py-1 text-xs text-white">
          发布到主站
        </button>
      </form>
    </div>
  );
}
