"use client";

import { ENV_LAYOUT } from "./environment-layout";

export type NightstandModelProps = {
  position?: [number, number, number];
};

/** 床头柜（含抽屉细节）：独立模型 */
export function NightstandModel({
  position = [
    ENV_LAYOUT.nightstand.position[0],
    0,
    ENV_LAYOUT.nightstand.position[2],
  ],
}: NightstandModelProps) {
  const drawerZ = 0.182;
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[0.42, 0.44, 0.36]} />
        <meshStandardMaterial color="#d8c8b4" roughness={0.78} metalness={0.02} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.46, 0]}>
        <boxGeometry args={[0.46, 0.04, 0.4]} />
        <meshStandardMaterial color="#efe4d6" roughness={0.62} metalness={0.06} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.28, drawerZ]}>
        <boxGeometry args={[0.34, 0.12, 0.02]} />
        <meshStandardMaterial color="#e9ddd0" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.14, drawerZ]}>
        <boxGeometry args={[0.34, 0.12, 0.02]} />
        <meshStandardMaterial color="#e9ddd0" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh castShadow position={[0, 0.28, drawerZ + 0.018]}>
        <boxGeometry args={[0.09, 0.014, 0.014]} />
        <meshStandardMaterial color="#cdbba6" roughness={0.42} metalness={0.18} />
      </mesh>
      <mesh castShadow position={[0, 0.14, drawerZ + 0.018]}>
        <boxGeometry args={[0.09, 0.014, 0.014]} />
        <meshStandardMaterial color="#cdbba6" roughness={0.42} metalness={0.18} />
      </mesh>
    </group>
  );
}
