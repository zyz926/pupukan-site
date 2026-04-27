"use client";

import { useSpring, animated } from "@react-spring/three";
import { useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import {
  BED_COVER_GROUP_Y_EPS,
  MATTRESS_TOP_Y,
  QUILT_COVER_THICKNESS_M,
} from "./bed-dimensions";
import { QuiltClothMesh } from "./QuiltClothMesh";
import { clearTextureFromLoaderCache } from "./bed-scene-quality";

const AnimatedGroup = animated.group;
const COVER_FORWARD_OFFSET_Z = 0.19;
const COVER_FLOAT_MASS = 1;
const COVER_LINEAR_DAMPING = 0.3;
const COVER_ANGULAR_DAMPING = 0.4;
const COVER_DROP_HEIGHT = 0.28;

type BedCoverInnerProps = {
  textureSrc: string;
  patternScale?: number;
  patternOffsetX?: number;
  patternOffsetY?: number;
  patternRotationDeg?: number;
  patternMode?: "cover" | "tile" | "layout";
  quiltStrength?: "light" | "medium" | "strong";
  laidOn: boolean;
  onDragStateChange?: (dragging: boolean) => void;
  clothNx?: number;
  clothNz?: number;
  clothPbdIterations?: number;
  clothMaxStepDt?: number;
  clothNormalInterval?: number;
};

function BedCoverInner({
  textureSrc,
  patternScale = 1,
  patternOffsetX = 0,
  patternOffsetY = 0,
  patternRotationDeg = 0,
  patternMode = "cover",
  quiltStrength = "medium",
  laidOn,
  onDragStateChange,
  clothNx,
  clothNz,
  clothPbdIterations,
  clothMaxStepDt,
  clothNormalInterval,
}: BedCoverInnerProps) {
  const gl = useThree((s) => s.gl);
  const maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy?.() ?? 8);

  const tex = useTexture(textureSrc);
  const prevTextureSrcRef = useRef(textureSrc);

  useEffect(() => {
    const prev = prevTextureSrcRef.current;
    if (prev !== textureSrc) {
      clearTextureFromLoaderCache(prev);
      prevTextureSrcRef.current = textureSrc;
    }
  }, [textureSrc]);

  const T = QUILT_COVER_THICKNESS_M;
  const restY = MATTRESS_TOP_Y + T + BED_COVER_GROUP_Y_EPS;
  const coverSpringFriction = 22 + COVER_LINEAR_DAMPING * 20;
  const coverSpringTension = 128 - COVER_ANGULAR_DAMPING * 18;

  useEffect(() => {
    /* eslint-disable react-hooks/immutability -- configure Three.js texture after useTexture */
    const printRepeat =
      patternMode === "tile" ? Math.min(2, Math.max(0.4, patternScale)) : 1;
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
    /* eslint-enable react-hooks/immutability */
  }, [
    tex,
    patternMode,
    patternScale,
    patternOffsetX,
    patternOffsetY,
    patternRotationDeg,
    maxAniso,
  ]);

  const { positionY, scale, rotationX } = useSpring({
    // Landing keeps a tiny bounce; tidying keeps transitions smooth and cushioned.
    positionY: laidOn ? restY : restY + COVER_DROP_HEIGHT,
    scale: laidOn ? 1 : 1.015,
    rotationX: laidOn ? 0 : -0.03,
    config: (key) => {
      if (key === "positionY") {
        return laidOn
          ? {
              mass: COVER_FLOAT_MASS,
              tension: coverSpringTension + 18,
              friction: coverSpringFriction - 3,
            }
          : {
              mass: COVER_FLOAT_MASS,
              tension: coverSpringTension,
              friction: coverSpringFriction,
            };
      }
      return { mass: 0.42, tension: 150, friction: 28 };
    },
  });

  return (
    <AnimatedGroup
      position-y={positionY}
      position-z={COVER_FORWARD_OFFSET_Z}
      scale={scale}
      rotation-x={rotationX}
    >
      <QuiltClothMesh
        map={tex}
        normalMap={null}
        roughnessMap={null}
        quiltStrength={quiltStrength}
        laidOn={laidOn}
        onDragStateChange={onDragStateChange}
        clothNx={clothNx}
        clothNz={clothNz}
        clothPbdIterations={clothPbdIterations}
        clothMaxStepDt={clothMaxStepDt}
        clothNormalInterval={clothNormalInterval}
      />
    </AnimatedGroup>
  );
}

export function BedCover(props: BedCoverInnerProps) {
  return (
    <Suspense fallback={null}>
      <BedCoverInner {...props} />
    </Suspense>
  );
}
