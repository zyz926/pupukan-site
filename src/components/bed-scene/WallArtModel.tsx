"use client";

import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

const DUMMY_ART_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5m6wAAAABJRU5ErkJggg==";

export type WallArtModelProps = {
  imageSrc?: string;
  position?: [number, number, number];
};

/** 墙上相框：独立模型 */
export function WallArtModel({
  imageSrc,
  position = [1.2, 1.5, -1.16],
}: WallArtModelProps) {
  const hasImage = Boolean(imageSrc?.trim());
  const artTexture = useLoader(
    THREE.TextureLoader,
    hasImage ? imageSrc!.trim() : DUMMY_ART_DATA_URI,
  );
  return (
    <group position={position}>
      <mesh receiveShadow>
        <boxGeometry args={[0.48, 0.62, 0.03]} />
        <meshStandardMaterial color="#fbf8f2" roughness={0.78} metalness={0} />
      </mesh>
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[0.36, 0.48]} />
        <meshStandardMaterial
          color={hasImage ? "#ffffff" : "#dfd1bf"}
          roughness={0.68}
          metalness={0}
          map={hasImage ? artTexture : null}
          emissive={hasImage ? "#1a1a1a" : "#000000"}
          emissiveIntensity={hasImage ? 0.14 : 0}
        />
      </mesh>
    </group>
  );
}
