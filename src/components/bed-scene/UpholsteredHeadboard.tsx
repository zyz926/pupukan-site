"use client";

import { RoundedBox } from "@react-three/drei";
import { memo, useEffect, useMemo } from "react";
import type { CanvasTexture } from "three";
import { BED_LENGTH, BED_WIDTH, MATTRESS_TOP_Y } from "./bed-dimensions";
import { createHeadboardFabricBumpTexture } from "./headboard-fabric";

/** 床垫顶面以上的床头可见高度（米），约 55cm */
const HEADBOARD_HEIGHT = 0.55;
/** 中央软包厚度（米） */
const PANEL_DEPTH = 0.095;
/** 中缝宽度 */
const CENTER_GAP = 0.014;
/** 侧翼宽度（沿床宽方向） */
const WING_WIDTH_X = 0.042;
/** 侧翼厚度（沿床长方向，略薄于软包） */
const WING_DEPTH_Z = 0.038;
const RADIUS = 0.022;

function useHeadboardFabricMaterial() {
  const bumpMap = useMemo<CanvasTexture>(
    () => createHeadboardFabricBumpTexture(),
    [],
  );

  useEffect(() => {
    return () => {
      bumpMap.dispose();
    };
  }, [bumpMap]);

  const materialProps = useMemo(
    () => ({
      color: "#8f867c" as const,
      roughness: 0.9,
      metalness: 0,
      bumpMap: bumpMap ?? undefined,
      bumpScale: bumpMap ? 0.05 : 0,
    }),
    [bumpMap],
  );

  return materialProps;
}

function UpholsteredHeadboardInner() {
  const fabric = useHeadboardFabricMaterial();

  const wingW = WING_WIDTH_X;
  const gap = CENTER_GAP;
  const innerTotal = BED_WIDTH - 2 * wingW;
  const panelW = (innerTotal - gap) / 2;

  // 靠背向下延伸到床底（地面 y=0），顶部保持原有可见高度
  const extendedHeight = HEADBOARD_HEIGHT + MATTRESS_TOP_Y;
  const centerY = extendedHeight / 2;
  const zBack = -BED_LENGTH / 2 + PANEL_DEPTH / 2 + 0.018;

  const leftPanelX = -BED_WIDTH / 2 + wingW + panelW / 2;
  const rightPanelX = BED_WIDTH / 2 - wingW - panelW / 2;
  const leftWingX = -BED_WIDTH / 2 + wingW / 2;
  const rightWingX = BED_WIDTH / 2 - wingW / 2;

  const wingAngle = 0.14;

  return (
    <group position={[0, 0, 0]}>
      <RoundedBox
        position={[leftPanelX, centerY, zBack]}
        args={[panelW, extendedHeight, PANEL_DEPTH]}
        radius={RADIUS}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      <RoundedBox
        position={[rightPanelX, centerY, zBack]}
        args={[panelW, extendedHeight, PANEL_DEPTH]}
        radius={RADIUS}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
      <group position={[leftWingX, centerY, zBack + 0.012]}>
        <RoundedBox
          args={[wingW, extendedHeight, WING_DEPTH_Z]}
          radius={RADIUS * 0.7}
          smoothness={3}
          castShadow
          rotation={[0, wingAngle, 0]}
        >
          <meshStandardMaterial {...fabric} />
        </RoundedBox>
      </group>
      <group position={[rightWingX, centerY, zBack + 0.012]}>
        <RoundedBox
          args={[wingW, extendedHeight, WING_DEPTH_Z]}
          radius={RADIUS * 0.7}
          smoothness={3}
          castShadow
          rotation={[0, -wingAngle, 0]}
        >
          <meshStandardMaterial {...fabric} />
        </RoundedBox>
      </group>
      {/* 中缝包条 + 顶部压边，增强靠背做工细节 */}
      <RoundedBox
        position={[0, centerY, zBack + PANEL_DEPTH * 0.48]}
        args={[CENTER_GAP * 0.7, extendedHeight - 0.03, 0.014]}
        radius={0.004}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial
          color="#8f867c"
          roughness={0.82}
          metalness={0}
          bumpMap={fabric.bumpMap}
          bumpScale={fabric.bumpScale ? fabric.bumpScale * 0.6 : 0}
        />
      </RoundedBox>
      <RoundedBox
        position={[0, extendedHeight - 0.012, zBack + PANEL_DEPTH * 0.46]}
        args={[BED_WIDTH - 0.02, 0.018, 0.016]}
        radius={0.005}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial
          color="#8f867c"
          roughness={0.82}
          metalness={0}
          bumpMap={fabric.bumpMap}
          bumpScale={fabric.bumpScale ? fabric.bumpScale * 0.5 : 0}
        />
      </RoundedBox>
    </group>
  );
}

export const UpholsteredHeadboard = memo(UpholsteredHeadboardInner);
