"use client";

import { CuboidCollider, RigidBody } from "@react-three/rapier";

/**
 * 物理地面：有厚度的固定碰撞体，防止床盖下垂穿透地面。
 * 顶面在 y=0 附近（与场景地板视觉平面一致）。
 */
export function GroundCollider() {
  const halfX = 20;
  const halfZ = 20;
  const halfY = 0.2;

  return (
    <RigidBody type="fixed" position={[0, -halfY, 0]} colliders={false}>
      <CuboidCollider args={[halfX, halfY, halfZ]} />
    </RigidBody>
  );
}

