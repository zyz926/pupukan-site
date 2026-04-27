"use client";

import { useTexture } from "@react-three/drei";
import { useEffect, useState } from "react";

export type BedSceneQualityTier = "low" | "medium" | "high";

export type BedScenePerfProfile = {
  tier: BedSceneQualityTier;
  /** Canvas `dpr` prop: [min, max] */
  dpr: [number, number];
  shadowMapSize: number;
  clothNx: number;
  clothNz: number;
  clothPbdIterations: number;
  /** Verlet 子步长上限（越大越稳、略贵） */
  clothMaxStepDt: number;
  /** 每 N 帧重算法线；>1 可显著降 CPU */
  clothNormalInterval: number;
  rapierSolverIterations: number;
  rapierInternalPgs: number;
  rapierMaxCcdSubsteps: number;
  rapierPredictionDistance: number;
  /** 与 props 求交集：低端可关陈设以减负 */
  allowAmbientDecor: boolean;
  /** WebGL powerPreference */
  glPowerPreference: "default" | "low-power";
};

const PROFILE_HIGH: BedScenePerfProfile = {
  tier: "high",
  dpr: [1, 2],
  shadowMapSize: 1536,
  clothNx: 30,
  clothNz: 30,
  clothPbdIterations: 12,
  clothMaxStepDt: 1 / 30,
  clothNormalInterval: 1,
  rapierSolverIterations: 10,
  rapierInternalPgs: 2,
  rapierMaxCcdSubsteps: 2,
  rapierPredictionDistance: 0.01,
  allowAmbientDecor: true,
  glPowerPreference: "default",
};

const PROFILE_MEDIUM: BedScenePerfProfile = {
  tier: "medium",
  dpr: [1, 1.75],
  shadowMapSize: 1024,
  clothNx: 24,
  clothNz: 24,
  clothPbdIterations: 10,
  clothMaxStepDt: 1 / 30,
  clothNormalInterval: 1,
  rapierSolverIterations: 8,
  rapierInternalPgs: 2,
  rapierMaxCcdSubsteps: 2,
  rapierPredictionDistance: 0.011,
  allowAmbientDecor: true,
  glPowerPreference: "default",
};

const PROFILE_LOW: BedScenePerfProfile = {
  tier: "low",
  dpr: [1, 1],
  shadowMapSize: 512,
  clothNx: 18,
  clothNz: 18,
  clothPbdIterations: 8,
  clothMaxStepDt: 1 / 45,
  clothNormalInterval: 2,
  rapierSolverIterations: 6,
  rapierInternalPgs: 1,
  rapierMaxCcdSubsteps: 1,
  rapierPredictionDistance: 0.014,
  allowAmbientDecor: false,
  glPowerPreference: "low-power",
};

function readDeviceMemory(): number | undefined {
  const dm = (
    navigator as Navigator & { deviceMemory?: number }
  ).deviceMemory;
  return typeof dm === "number" ? dm : undefined;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 启发式设备分级（无 GPU 探针依赖，SSR 返回 medium）。
 */
export function getBedScenePerfProfile(
  explicit?: BedSceneQualityTier | "auto",
): BedScenePerfProfile {
  const tier =
    explicit && explicit !== "auto"
      ? explicit
      : typeof window === "undefined"
        ? "medium"
        : pickTierHeuristic();

  switch (tier) {
    case "high":
      return { ...PROFILE_HIGH };
    case "low":
      return { ...PROFILE_LOW };
    default:
      return { ...PROFILE_MEDIUM };
  }
}

function pickTierHeuristic(): BedSceneQualityTier {
  if (prefersReducedMotion()) return "low";

  const cores =
    typeof navigator.hardwareConcurrency === "number"
      ? navigator.hardwareConcurrency
      : 4;
  const mem = readDeviceMemory();

  if (mem !== undefined && mem <= 4) return "low";
  if (cores <= 4) return "low";
  if (mem !== undefined && mem >= 8 && cores >= 8) return "high";
  if (cores >= 8 && (mem === undefined || mem >= 6)) return "high";
  return "medium";
}

/** 去重后预加载花型贴图（drei useTexture 全局缓存） */
export function preloadPatternTextureUrls(urls: string[]) {
  const seen = new Set<string>();
  for (const u of urls) {
    const s = u?.trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    useTexture.preload(s);
  }
}

/** 切换花型时释放 useLoader 缓存，降低长期浏览的显存占用（再访问会重新加载） */
export function clearTextureFromLoaderCache(url: string) {
  const s = url?.trim();
  if (!s) return;
  useTexture.clear(s);
}

/**
 * 首帧与 SSR 使用 medium，避免 hydration 不一致；挂载后再按设备刷新。
 */
export function useBedScenePerfProfile(
  explicit?: BedSceneQualityTier | "auto",
): BedScenePerfProfile {
  const stable = explicit ?? "auto";
  const [profile, setProfile] = useState<BedScenePerfProfile>(() =>
    getBedScenePerfProfile(stable === "auto" ? "medium" : stable),
  );
  useEffect(() => {
    setProfile(getBedScenePerfProfile(stable));
  }, [stable]);
  return profile;
}
