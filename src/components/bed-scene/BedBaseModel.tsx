"use client";

import { BED_LENGTH, BED_WIDTH, bedDimensions } from "./bed-dimensions";

export function BedBaseModel() {
  const { platformH, fluffH } = bedDimensions;
  const platY = platformH / 2;
  const fluffY = platformH + fluffH / 2;

  const legInset = 0.085;
  const legH = platformH;
  const legY = legH / 2;
  const corners: [number, number][] = [
    [-BED_WIDTH / 2 + legInset, BED_LENGTH / 2 - legInset],
    [BED_WIDTH / 2 - legInset, BED_LENGTH / 2 - legInset],
    [-BED_WIDTH / 2 + legInset, -BED_LENGTH / 2 + legInset],
    [BED_WIDTH / 2 - legInset, -BED_LENGTH / 2 + legInset],
  ];

  return (
    <group>
      <mesh castShadow receiveShadow position={[0, platY, 0]}>
        <boxGeometry args={[BED_WIDTH + 0.015, platformH, BED_LENGTH + 0.015]} />
        <meshStandardMaterial color="#e5dfd7" roughness={0.82} metalness={0.03} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, platformH - 0.012, 0]}>
        <boxGeometry args={[BED_WIDTH + 0.02, 0.016, BED_LENGTH + 0.02]} />
        <meshStandardMaterial
          color="#cfc6bb"
          roughness={0.55}
          metalness={0.12}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[0, fluffY, 0]}>
        <boxGeometry args={[BED_WIDTH - 0.04, fluffH, BED_LENGTH - 0.08]} />
        <meshStandardMaterial color="#f7f3ec" roughness={0.92} metalness={0} />
      </mesh>
      {corners.map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, legY, z]}>
          <boxGeometry args={[0.07, legH, 0.07]} />
          <meshStandardMaterial color="#b9aea2" roughness={0.52} metalness={0.18} />
        </mesh>
      ))}
    </group>
  );
}
