"use client";

import { ENV_LAYOUT } from "./environment-layout";

export type TableLampModelProps = {
  position?: [number, number, number];
};

/** 床头台灯：独立模型（无点光源，仅几何） */
export function TableLampModel({
  position = [
    ENV_LAYOUT.nightstand.position[0],
    0.48,
    ENV_LAYOUT.nightstand.position[2],
  ],
}: TableLampModelProps) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.025, 24]} />
        <meshStandardMaterial color="#e8ddcf" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.2, 16]} />
        <meshStandardMaterial color="#d7c9b9" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.14, 0.19, 0.19, 28, 1, true]} />
        <meshStandardMaterial
          color="#fffdf8"
          roughness={0.88}
          metalness={0}
          side={2}
        />
      </mesh>
    </group>
  );
}
