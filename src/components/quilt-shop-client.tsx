"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { preloadPatternTextureUrls } from "@/components/bed-scene/bed-scene-quality";
import { useFavoritesStore } from "@/stores/favorites-store";

export type ShowcasePattern = {
  id: string;
  name: string;
  imageUrl: string;
  thumbUrl: string;
  realImageUrl: string;
  skuId: string;
  priceCents: number;
  /** 当前花型对应 SKU 库存 */
  stock?: number;
  renderScale: number;
  renderOffsetX: number;
  renderOffsetY: number;
  renderRotationDeg: number;
  renderMode: "cover" | "tile" | "layout";
  renderQuiltStrength: "light" | "medium" | "strong";
  tileImageUrl: string | null;
  layoutImageUrl: string | null;
};

/** 选项栏「无床盖」对应 id，不渲染 3D 床盖、不可加入购物车 */
export const COVER_NONE_PATTERN_ID = "__cover_none__";
const WHITE_ART_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/xcAAusB9WlY5TQAAAAASUVORK5CYII=";
const MAX_PRELOAD_TEXTURES = 3;

function pickTexturePreloadCount() {
  if (typeof navigator === "undefined") return MAX_PRELOAD_TEXTURES;
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  if (connection?.saveData) return 1;
  if (connection?.effectiveType === "2g" || connection?.effectiveType === "slow-2g") {
    return 1;
  }
  if (connection?.effectiveType === "3g") return 2;
  return MAX_PRELOAD_TEXTURES;
}
const BedSceneCanvas = dynamic(
  () => import("@/components/bed-scene/BedSceneContent").then((m) => m.BedSceneCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-full min-h-[min(55vh,420px)] w-full animate-pulse bg-stone-100/80" />
    ),
  },
);

type QuiltShopClientProps = {
  patterns: ShowcasePattern[];
  productName: string;
  /** 首页：单列布局；商品页：侧栏布局 */
  storefrontVariant?: "home" | "product";
};

export function QuiltShopClient({
  patterns,
  productName,
  storefrontVariant = "product",
}: QuiltShopClientProps) {
  const favoritesHydrate = useFavoritesStore((s) => s.hydrate);
  const toggleFavorite = useFavoritesStore((s) => s.toggleSku);
  const isFavorite = useFavoritesStore((s) => s.isFavorite);

  useEffect(() => {
    favoritesHydrate();
  }, [favoritesHydrate]);

  const coverChoices = useMemo(() => {
    const none: ShowcasePattern = {
      id: COVER_NONE_PATTERN_ID,
      name: "无床盖",
      imageUrl: "",
      thumbUrl: "",
      realImageUrl: "",
      skuId: "",
      priceCents: 0,
      stock: 0,
      renderScale: 1,
      renderOffsetX: 0,
      renderOffsetY: 0,
      renderRotationDeg: 0,
      renderMode: "cover",
      renderQuiltStrength: "medium",
      tileImageUrl: null,
      layoutImageUrl: null,
    };
    return [none, ...patterns];
  }, [patterns]);

  const [patternIndex, setPatternIndex] = useState(() =>
    patterns.length > 0 ? 1 : 0,
  );
  const [laidOn, setLaidOn] = useState(true);
  const [forceHideCover, setForceHideCover] = useState(false);
  const [showRealPhotoViewer, setShowRealPhotoViewer] = useState(false);
  const [sceneActive, setSceneActive] = useState(false);
  const layAnimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coverShowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = coverChoices[patternIndex];

  const selectPattern = useCallback(
    (index: number) => {
      if (index === patternIndex || !coverChoices[index]) return;
      const p = coverChoices[index];
      if (p?.id === COVER_NONE_PATTERN_ID) {
        if (layAnimTimerRef.current) clearTimeout(layAnimTimerRef.current);
        if (coverShowTimerRef.current) clearTimeout(coverShowTimerRef.current);
        setForceHideCover(false);
        setPatternIndex(index);
        setLaidOn(true);
      } else {
        if (layAnimTimerRef.current) clearTimeout(layAnimTimerRef.current);
        if (coverShowTimerRef.current) clearTimeout(coverShowTimerRef.current);
        setForceHideCover(true);
        setLaidOn(false);
        setPatternIndex(index);
        coverShowTimerRef.current = setTimeout(() => {
          setForceHideCover(false);
          coverShowTimerRef.current = null;
        }, 40);
        layAnimTimerRef.current = setTimeout(() => {
          setLaidOn(true);
          layAnimTimerRef.current = null;
        }, 240);
      }
      if (p && p.id !== COVER_NONE_PATTERN_ID) {
        void fetch("/api/analytics/pattern", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patternId: p.id, type: "SELECT" }),
        });
      }
    },
    [coverChoices, patternIndex],
  );

  useEffect(() => {
    // 首屏先显示静态图，浏览器空闲后再加载 3D，避免初始主线程卡顿。
    const activate = () => setSceneActive(true);
    if (typeof window === "undefined") return;
    const idle = (
      window as Window & {
        requestIdleCallback?: (
          cb: IdleRequestCallback,
          options?: IdleRequestOptions,
        ) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;
    const cancelIdle = (
      window as Window & {
        cancelIdleCallback?: (id: number) => void;
      }
    ).cancelIdleCallback;
    if (idle) {
      const idleId = idle(() => activate(), { timeout: 1200 });
      return () => {
        if (cancelIdle) cancelIdle(idleId);
      };
    }
    const timerId = window.setTimeout(activate, 600);
    return () => window.clearTimeout(timerId);
  }, []);

  useEffect(() => {
    if (!sceneActive) return;
    const urls: string[] = [];
    const preloadLimit = pickTexturePreloadCount();
    const start = Math.max(0, patternIndex - 1);
    const nearby = coverChoices.slice(start, start + 2);
    const fallback = coverChoices.slice(0, preloadLimit);
    const preloadTargets = [...nearby, ...fallback];
    for (const p of preloadTargets) {
      if (urls.length >= preloadLimit) break;
      if (p.imageUrl) urls.push(p.imageUrl);
      if (urls.length >= preloadLimit) break;
      if (p.tileImageUrl) urls.push(p.tileImageUrl);
      if (urls.length >= preloadLimit) break;
      if (p.layoutImageUrl) urls.push(p.layoutImageUrl);
    }
    preloadPatternTextureUrls(urls);
  }, [coverChoices, patternIndex, sceneActive]);

  useEffect(() => {
    return () => {
      if (layAnimTimerRef.current) clearTimeout(layAnimTimerRef.current);
      if (coverShowTimerRef.current) clearTimeout(coverShowTimerRef.current);
    };
  }, []);

  if (!current || patterns.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/80 px-6 py-14 text-center">
        <p className="text-sm text-stone-600">暂无花型数据，请在后台添加。</p>
      </div>
    );
  }

  const showCover = current.id !== COVER_NONE_PATTERN_ID && !forceHideCover;
  const textureSrc =
    current.renderMode === "layout"
      ? current.layoutImageUrl || current.imageUrl || patterns[0]?.imageUrl || ""
      : current.tileImageUrl || current.imageUrl || patterns[0]?.imageUrl || "";
  const patternScale = current.renderScale || 1;
  const patternOffsetX = current.renderOffsetX || 0;
  const patternOffsetY = current.renderOffsetY || 0;
  const patternRotationDeg = current.renderRotationDeg || 0;
  const patternMode = current.renderMode || "cover";
  const quiltStrength = current.renderQuiltStrength || "medium";
  const wallArtImageSrc =
    current.id === COVER_NONE_PATTERN_ID
      ? WHITE_ART_DATA_URI
      : current.realImageUrl || "";
  const previewImageSrc = current.thumbUrl || current.imageUrl || "";
  const canOpen3D = Boolean(textureSrc);

  const patternChipGrid = (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {coverChoices.map((p, i) => {
        const isNone = p.id === COVER_NONE_PATTERN_ID;
        const src = !isNone ? p.thumbUrl || p.imageUrl : "";
        const selected = i === patternIndex;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPattern(i)}
            title={p.name}
            aria-label={`选择花型 ${p.name}`}
            className={`relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border-2 text-sm font-medium shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-2 ${
              selected
                ? "border-teal-800 ring-2 ring-teal-600/40 ring-offset-2 ring-offset-stone-50"
                : isNone
                  ? "border-dashed border-stone-300 bg-white text-stone-500 hover:border-stone-400"
                  : "border-stone-200 bg-white hover:border-teal-300/80"
            }`}
          >
            {isNone ? (
              <span className="px-1 text-center leading-tight">无床盖</span>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={src}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            )}
          </button>
        );
      })}
    </div>
  );

  const photoModal =
    showRealPhotoViewer &&
    current.id !== COVER_NONE_PATTERN_ID &&
    wallArtImageSrc ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
        onClick={() => setShowRealPhotoViewer(false)}
      >
        <div className="relative max-h-[92vh] max-w-[92vw]">
          <button
            type="button"
            onClick={() => setShowRealPhotoViewer(false)}
            className="absolute -right-2 -top-2 rounded-full bg-white px-2 py-1 text-xs text-zinc-700"
          >
            关闭
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={wallArtImageSrc}
            alt={`${current.name} 实物高清图`}
            className="max-h-[92vh] max-w-[92vw] rounded object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    ) : null;

  if (storefrontVariant === "home") {
    return (
      <div className="flex w-full flex-col gap-5 sm:gap-6">
        <div className="relative h-[min(55vh,420px)] w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100/50 shadow-inner ring-1 ring-black/[0.03]">
          {sceneActive ? (
            <BedSceneCanvas
              textureSrc={textureSrc}
              patternScale={patternScale}
              patternOffsetX={patternOffsetX}
              patternOffsetY={patternOffsetY}
              patternRotationDeg={patternRotationDeg}
              patternMode={patternMode}
              quiltStrength={quiltStrength}
              laidOn={laidOn}
              showCover={showCover}
              wallArtImageSrc={wallArtImageSrc}
              physicsResetKey={current.id}
              enableAmbientDecor
              environmentPreset="cozyRich"
            />
          ) : (
            <div className="relative flex h-full w-full items-center justify-center bg-stone-100">
              {previewImageSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewImageSrc}
                  alt={`${current.name} 预览图`}
                  className="h-full w-full object-cover opacity-85"
                  loading="eager"
                  decoding="async"
                />
              ) : null}
              <button
                type="button"
                disabled={!canOpen3D}
                onClick={() => setSceneActive(true)}
                className="absolute rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur disabled:cursor-not-allowed disabled:opacity-50"
              >
                进入3D预览
              </button>
            </div>
          )}
        </div>

        <p className="rounded-xl border border-stone-100 bg-stone-50/80 px-4 py-3 text-center text-sm text-stone-600 shadow-sm">
          <span className="font-semibold text-stone-900">{productName}</span>
          <span className="mx-2 text-stone-300">·</span>
          当前花型{" "}
          <span className="font-semibold text-stone-900">{current.name}</span>
          {!showCover ? <span className="ml-2 text-stone-400">（无床盖预览）</span> : null}
        </p>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowRealPhotoViewer(true)}
            disabled={current.id === COVER_NONE_PATTERN_ID || !wallArtImageSrc}
            className="text-sm font-semibold text-teal-800 underline decoration-teal-600/40 underline-offset-[6px] transition hover:text-teal-700 hover:decoration-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
          >
            点击查看高清实物图
          </button>
        </div>

        <div className="overflow-visible">
          <div className="rounded-2xl border border-stone-200/80 bg-gradient-to-b from-stone-50/90 to-white/80 p-4 shadow-sm sm:p-5">
            <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">
              花型
            </p>
            {patternChipGrid}
          </div>
        </div>

        {photoModal}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <div className="relative min-h-[min(55vh,420px)] w-full min-w-0 flex-1 overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100/50 shadow-inner ring-1 ring-black/[0.03]">
          {sceneActive ? (
            <BedSceneCanvas
              textureSrc={textureSrc}
              patternScale={patternScale}
              patternOffsetX={patternOffsetX}
              patternOffsetY={patternOffsetY}
              patternRotationDeg={patternRotationDeg}
              patternMode={patternMode}
              quiltStrength={quiltStrength}
              laidOn={laidOn}
              showCover={showCover}
              wallArtImageSrc={wallArtImageSrc}
              physicsResetKey={current.id}
              enableAmbientDecor
              environmentPreset="cozyRich"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-stone-100">
              {previewImageSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewImageSrc}
                  alt={`${current.name} 预览图`}
                  className="h-full w-full object-cover opacity-85"
                  loading="eager"
                  decoding="async"
                />
              ) : null}
              <button
                type="button"
                disabled={!canOpen3D}
                onClick={() => setSceneActive(true)}
                className="absolute rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur disabled:cursor-not-allowed disabled:opacity-50"
              >
                进入3D预览
              </button>
            </div>
          )}
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-3 rounded-2xl border border-stone-200/80 bg-gradient-to-b from-white to-stone-50/90 p-4 shadow-sm lg:max-w-[280px] lg:pt-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                {productName}
              </p>
              <p className="mt-0.5 text-sm text-teal-800">展示预览页</p>
            </div>
            {showCover && current.skuId ? (
              <button
                type="button"
                onClick={() => toggleFavorite(current.skuId)}
                className={`rounded-full p-2 transition ${
                  isFavorite(current.skuId)
                    ? "text-rose-600"
                    : "text-stone-400 hover:text-rose-500"
                }`}
                aria-label={isFavorite(current.skuId) ? "取消收藏" : "收藏"}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </button>
            ) : null}
          </div>

          <div>
            <p className="text-sm text-stone-600">
              规格（花型）
              <span className="ml-2 font-semibold text-stone-900">{current.name}</span>
            </p>
            <p className="mt-1 text-sm text-stone-500">
              {showCover ? "仅用于花型视觉展示，不提供交易功能。" : "无床盖预览"}
            </p>
          </div>
        </aside>
      </div>

      <p className="rounded-xl border border-stone-100 bg-stone-50/80 px-4 py-3 text-center text-sm text-stone-600 shadow-sm lg:hidden">
        <span className="font-semibold text-stone-900">{productName}</span>
        <span className="mx-2 text-stone-300">·</span>
        当前花型{" "}
        <span className="font-semibold text-stone-900">{current.name}</span>
        {!showCover ? <span className="ml-2 text-stone-400">（无床盖预览）</span> : null}
      </p>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setShowRealPhotoViewer(true)}
          disabled={current.id === COVER_NONE_PATTERN_ID || !wallArtImageSrc}
          className="text-sm font-semibold text-teal-800 underline decoration-teal-600/40 underline-offset-[6px] transition hover:text-teal-700 hover:decoration-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
        >
          点击查看高清实物图
        </button>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-gradient-to-b from-stone-50/90 to-white/80 p-4 shadow-sm sm:p-5">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">
          花型
        </p>
        {patternChipGrid}
      </div>

      {photoModal}
    </div>
  );
}
