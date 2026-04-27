"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Candidate3DPreview } from "@/components/admin/Candidate3DPreview";
import { updatePatternRenderMetaFormAction } from "@/app/actions/admin";
import type { PatternRenderMeta } from "@/lib/pattern-render-meta";

type Props = {
  patternId: string;
  patternName: string;
  imageUrl: string;
  initialMeta: PatternRenderMeta;
};

export function PatternRenderEditor({
  patternId,
  patternName,
  imageUrl,
  initialMeta,
}: Props) {
  const [scale, setScale] = useState(initialMeta.scale);
  const [offsetX, setOffsetX] = useState(initialMeta.offsetX);
  const [offsetY, setOffsetY] = useState(initialMeta.offsetY);
  const [rotationDeg, setRotationDeg] = useState(initialMeta.rotationDeg);
  const [tileMode, setTileMode] = useState<PatternRenderMeta["tileMode"]>(
    initialMeta.tileMode,
  );
  const [quiltStrength, setQuiltStrength] = useState(
    initialMeta.quiltStrength,
  );

  const textureSrc = useMemo(() => {
    if (tileMode === "layout") {
      return initialMeta.layoutImageUrl || initialMeta.tileImageUrl || imageUrl;
    }
    return initialMeta.tileImageUrl || imageUrl;
  }, [tileMode, initialMeta.layoutImageUrl, initialMeta.tileImageUrl, imageUrl]);

  const previewMode =
    tileMode === "layout" ? "layout" : tileMode === "tile" ? "tile" : "cover";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">花型渲染参数</h1>
          <p className="mt-1 text-sm text-zinc-500">{patternName}</p>
        </div>
        <Link
          href="/admin/patterns"
          className="text-sm text-zinc-600 underline hover:text-zinc-900"
        >
          返回花型列表
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,280px)_1fr]">
        <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
          <p className="mb-2 text-xs font-medium text-zinc-500">实时预览</p>
          <Candidate3DPreview
            textureSrc={textureSrc}
            mode={previewMode}
            scale={scale}
            offsetX={offsetX}
            offsetY={offsetY}
            rotationDeg={rotationDeg}
            quiltStrength={quiltStrength}
          />
        </div>

        <form action={updatePatternRenderMetaFormAction} className="space-y-5">
          <input type="hidden" name="patternId" value={patternId} />
          <input type="hidden" name="scale" value={String(scale)} />
          <input type="hidden" name="offsetX" value={String(offsetX)} />
          <input type="hidden" name="offsetY" value={String(offsetY)} />
          <input type="hidden" name="rotationDeg" value={String(rotationDeg)} />
          <input type="hidden" name="tileMode" value={tileMode} />
          <input type="hidden" name="quiltStrength" value={quiltStrength} />

          <div>
            <label className="text-sm font-medium text-zinc-700">贴图模式</label>
            <select
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              value={tileMode}
              onChange={(e) =>
                setTileMode(e.target.value as PatternRenderMeta["tileMode"])
              }
            >
              <option value="cover">覆盖（默认）</option>
              <option value="tile">平铺纹样</option>
              <option value="layout">整床布局</option>
            </select>
          </div>

          <div>
            <label className="flex justify-between text-sm font-medium text-zinc-700">
              <span>缩放</span>
              <span className="font-mono text-xs text-zinc-500">{scale.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.4}
              max={2}
              step={0.01}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex justify-between text-sm font-medium text-zinc-700">
                <span>水平偏移</span>
                <span className="font-mono text-xs text-zinc-500">
                  {offsetX.toFixed(2)}
                </span>
              </label>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </div>
            <div>
              <label className="flex justify-between text-sm font-medium text-zinc-700">
                <span>垂直偏移</span>
                <span className="font-mono text-xs text-zinc-500">
                  {offsetY.toFixed(2)}
                </span>
              </label>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </div>
          </div>

          <div>
            <label className="flex justify-between text-sm font-medium text-zinc-700">
              <span>旋转（度）</span>
              <span className="font-mono text-xs text-zinc-500">
                {rotationDeg.toFixed(0)}°
              </span>
            </label>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={rotationDeg}
              onChange={(e) => setRotationDeg(Number(e.target.value))}
              className="mt-2 w-full"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-zinc-700">绗缝强度</label>
            <select
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              value={quiltStrength}
              onChange={(e) =>
                setQuiltStrength(
                  e.target.value as PatternRenderMeta["quiltStrength"],
                )
              }
            >
              <option value="light">轻</option>
              <option value="medium">中</option>
              <option value="strong">强</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-zinc-900 py-3 text-sm font-medium text-white hover:bg-zinc-800"
          >
            保存渲染参数
          </button>
          <p className="text-xs text-zinc-500">
            提示：若曾生成多张贴图，请在「花型管理」中替换图片；此处保存的是 JSON
            元数据（data/pattern-render-meta.json）。
          </p>
        </form>
      </div>
    </div>
  );
}
