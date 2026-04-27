"use client";

/** 后墙：独立模型，与场景灯光/相机解耦 */
export function BackWallModel() {
  return (
    <mesh position={[0, 1.1, -1.18]} receiveShadow>
      <planeGeometry args={[6.5, 3.4]} />
      <meshStandardMaterial color="#ffffff" roughness={0.82} metalness={0} />
    </mesh>
  );
}
