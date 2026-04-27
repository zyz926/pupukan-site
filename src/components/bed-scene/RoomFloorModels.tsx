"use client";

import {
  ROOM_FLOOR_CENTER_Z,
  ROOM_FLOOR_DEPTH,
  ROOM_WALL_HALF_WIDTH,
} from "./room-layout";

/** 与后墙等宽的地面，不包含墙后及墙外左右延伸 */
export function MainFloorModel() {
  const w = ROOM_WALL_HALF_WIDTH * 2;
  const d = ROOM_FLOOR_DEPTH;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, ROOM_FLOOR_CENTER_Z]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color="#fbfbfa" roughness={0.97} metalness={0} />
    </mesh>
  );
}
