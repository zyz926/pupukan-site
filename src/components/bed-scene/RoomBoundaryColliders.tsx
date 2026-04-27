"use client";

import { ActiveCollisionTypes } from "@dimforge/rapier3d-compat";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import {
  ROOM_FLOOR_CENTER_Z,
  ROOM_FLOOR_DEPTH,
  ROOM_FRONT_Z,
  ROOM_WALL_CENTER_Y,
  ROOM_WALL_HALF_WIDTH,
  ROOM_WALL_HEIGHT,
  ROOM_WALL_Z,
} from "./room-layout";

const FLOOR_HALF_Y = 0.22;
const WALL_THICK = 0.06;
const WALL_HALF_Y = ROOM_WALL_HEIGHT / 2;

/**
 * 与裁剪地板、后墙对齐的固定碰撞：地面盒 + 后墙 + 左右墙 + 前挡板。
 */
export function RoomBoundaryColliders() {
  const halfZ = ROOM_FLOOR_DEPTH / 2;
  const halfX = ROOM_WALL_HALF_WIDTH;

  return (
    <>
      <RigidBody type="fixed" position={[0, -FLOOR_HALF_Y, ROOM_FLOOR_CENTER_Z]} colliders={false}>
        <CuboidCollider
          args={[halfX, FLOOR_HALF_Y, halfZ]}
          activeCollisionTypes={ActiveCollisionTypes.ALL}
          contactSkin={0.002}
        />
      </RigidBody>

      <RigidBody
        type="fixed"
        position={[0, ROOM_WALL_CENTER_Y, ROOM_WALL_Z - WALL_THICK / 2]}
        colliders={false}
      >
        <CuboidCollider
          args={[halfX, WALL_HALF_Y, WALL_THICK / 2]}
          activeCollisionTypes={ActiveCollisionTypes.ALL}
          contactSkin={0.002}
        />
      </RigidBody>

      <RigidBody
        type="fixed"
        position={[-halfX - WALL_THICK / 2, ROOM_WALL_CENTER_Y * 0.65, ROOM_FLOOR_CENTER_Z]}
        colliders={false}
      >
        <CuboidCollider
          args={[WALL_THICK / 2, WALL_HALF_Y * 1.1, halfZ]}
          activeCollisionTypes={ActiveCollisionTypes.ALL}
          contactSkin={0.002}
        />
      </RigidBody>

      <RigidBody
        type="fixed"
        position={[halfX + WALL_THICK / 2, ROOM_WALL_CENTER_Y * 0.65, ROOM_FLOOR_CENTER_Z]}
        colliders={false}
      >
        <CuboidCollider
          args={[WALL_THICK / 2, WALL_HALF_Y * 1.1, halfZ]}
          activeCollisionTypes={ActiveCollisionTypes.ALL}
          contactSkin={0.002}
        />
      </RigidBody>

      <RigidBody
        type="fixed"
        position={[0, ROOM_WALL_CENTER_Y * 0.65, ROOM_FRONT_Z]}
        colliders={false}
      >
        <CuboidCollider
          args={[halfX, WALL_HALF_Y * 1.05, WALL_THICK / 2]}
          activeCollisionTypes={ActiveCollisionTypes.ALL}
          contactSkin={0.002}
        />
      </RigidBody>
    </>
  );
}
