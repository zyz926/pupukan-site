"use client";

import { RoundedBox, useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  PILLOW_CENTER_Y,
  PILLOW_CENTER_Z,
  PILLOW_CENTERS_X,
  PILLOW_REST_ROTATION_X,
} from "./bed-dimensions";
import { InteractableRigidBody } from "./InteractableRigidBody";

const PILLOW_FALLBACK_TEX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/ee4jK0AAAAASUVORK5CYII=";
const PILLOW_BOX_ARGS: [number, number, number] = [0.58, 0.13, 0.32];
type InteractablePillowPairProps = {
  textureSrc?: string;
  usePattern: boolean;
  patternScale?: number;
  patternOffsetX?: number;
  patternOffsetY?: number;
  patternRotationDeg?: number;
  patternMode?: "cover" | "tile" | "layout";
  onDragStateChange?: (dragging: boolean) => void;
};

/** 两只枕头：独立可抓取抛掷；花型贴图与床盖同源且 UV 规则一致（独立 clone，避免与床盖争用同一 Texture） */
export function InteractablePillowPair({
  textureSrc,
  usePattern,
  patternScale = 1,
  patternOffsetX = 0,
  patternOffsetY = 0,
  patternRotationDeg = 0,
  patternMode = "cover",
  onDragStateChange,
}: InteractablePillowPairProps) {
  const gl = useThree((s) => s.gl);
  const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy?.() ?? 8);

  const patternUrl = useMemo(() => {
    if (usePattern && textureSrc?.trim()) return textureSrc.trim();
    return PILLOW_FALLBACK_TEX;
  }, [usePattern, textureSrc]);

  const shared = useTexture(patternUrl);

  const [map0, map1] = useMemo(() => {
    if (!usePattern) return [null, null] as const;
    const configure = (tex: THREE.Texture) => {
      const printRepeat =
        patternMode === "tile"
          ? Math.min(2, Math.max(0.4, patternScale))
          : 1;
      const useTile = patternMode === "tile";
      tex.wrapS = tex.wrapT = useTile
        ? THREE.RepeatWrapping
        : THREE.ClampToEdgeWrapping;
      tex.repeat.set(printRepeat, printRepeat);
      tex.center.set(0.5, 0.5);
      tex.rotation = (patternRotationDeg * Math.PI) / 180;
      tex.offset.set(patternOffsetX, patternOffsetY);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
    };
    const left = shared.clone();
    const right = shared.clone();
    configure(left);
    configure(right);
    return [left, right] as const;
  }, [
    usePattern,
    shared,
    patternMode,
    patternScale,
    patternOffsetX,
    patternOffsetY,
    patternRotationDeg,
    maxAniso,
  ]);

  useEffect(() => {
    return () => {
      map0?.dispose();
      map1?.dispose();
    };
  }, [map0, map1]);

  return (
    <>
      {PILLOW_CENTERS_X.map((cx, i) => (
        <InteractableRigidBody
          key={i}
          id={`pillow-${i}`}
          position={[cx, PILLOW_CENTER_Y, PILLOW_CENTER_Z]}
          rotation={[PILLOW_REST_ROTATION_X, 0, 0]}
          collider={[0.29, 0.065, 0.16]}
          mass={0.95}
          linearDamping={0.35}
          angularDamping={0.42}
          restitution={0.06}
          friction={0.78}
          throwBoost={1.35}
          angularBoost={0.55}
          startAsDynamic
          onDragStateChange={onDragStateChange}
        >
          <RoundedBox
            position={[0, 0, 0]}
            args={PILLOW_BOX_ARGS}
            radius={0.05}
            smoothness={5}
            castShadow
            renderOrder={6}
          >
            {usePattern && map0 && map1 ? (
              <meshStandardMaterial
                map={i === 0 ? map0 : map1}
                color="#f7f4ec"
                roughness={0.88}
                metalness={0}
                depthWrite
              />
            ) : (
              <meshStandardMaterial
                color="#fafafa"
                roughness={0.88}
                metalness={0}
                depthWrite
              />
            )}
          </RoundedBox>
        </InteractableRigidBody>
      ))}
    </>
  );
}
