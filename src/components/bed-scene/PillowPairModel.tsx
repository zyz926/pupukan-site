"use client";

import { RoundedBox, useTexture } from "@react-three/drei";
import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import {
  PILLOW_CENTER_Y,
  PILLOW_CENTER_Z,
  PILLOW_CENTERS_X,
  PILLOW_REST_ROTATION_X,
} from "./bed-dimensions";

const PILLOW_FALLBACK_TEX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/ee4jK0AAAAASUVORK5CYII=";
const PILLOW_BOX_ARGS: [number, number, number] = [0.58, 0.13, 0.32];
function PillowInstance({
  x,
  material,
}: {
  x: number;
  material: ReactNode;
}) {
  return (
    <group
      position={[x, PILLOW_CENTER_Y, PILLOW_CENTER_Z]}
      rotation={[PILLOW_REST_ROTATION_X, 0, 0]}
    >
      <RoundedBox
        args={PILLOW_BOX_ARGS}
        radius={0.05}
        smoothness={5}
        castShadow
        renderOrder={6}
      >
        {material}
      </RoundedBox>
    </group>
  );
}

export function PillowPairModel({
  textureSrc,
  usePattern,
}: {
  textureSrc?: string;
  usePattern: boolean;
}) {
  const baseMap = useTexture(
    usePattern && textureSrc && textureSrc.trim()
      ? textureSrc
      : PILLOW_FALLBACK_TEX,
  );
  const map = useMemo(() => {
    const tex = baseMap.clone();
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.center.set(0.5, 0.5);
    tex.rotation = 0;
    tex.repeat.set(1, 1);
    tex.offset.set(0, 0);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }, [baseMap]);

  useEffect(() => {
    return () => {
      map.dispose();
    };
  }, [map]);

  const plainMat = (
    <meshStandardMaterial
      color="#fafafa"
      roughness={0.88}
      metalness={0}
      depthWrite
    />
  );
  const patternedMat = (
    <meshStandardMaterial
      map={map}
      color="#f7f4ec"
      roughness={0.88}
      metalness={0}
      depthWrite
    />
  );

  return (
    <group>
      <PillowInstance
        x={PILLOW_CENTERS_X[0]}
        material={usePattern ? patternedMat : plainMat}
      />
      <PillowInstance
        x={PILLOW_CENTERS_X[1]}
        material={usePattern ? patternedMat : plainMat}
      />
    </group>
  );
}
