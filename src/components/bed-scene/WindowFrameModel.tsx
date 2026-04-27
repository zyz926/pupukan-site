"use client";

type WindowFrameModelProps = {
  position?: [number, number, number];
  width?: number;
  height?: number;
  depth?: number;
};

export function WindowFrameModel({
  position = [0, 1.35, -1.155],
  width = 1.62,
  height = 0.96,
  depth = 0.06,
}: WindowFrameModelProps) {
  const glassDepth = depth * 0.28;
  return (
    <group position={position}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color="#ece6da" roughness={0.7} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0, depth * 0.28]}>
        <boxGeometry args={[width - 0.08, height - 0.08, glassDepth]} />
        <meshStandardMaterial color="#cfe2ef" roughness={0.15} metalness={0.18} transparent opacity={0.38} />
      </mesh>
      <mesh position={[0, 0, depth * 0.32]}>
        <boxGeometry args={[0.032, height - 0.08, glassDepth]} />
        <meshStandardMaterial color="#dfd6c9" roughness={0.62} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0, depth * 0.32]}>
        <boxGeometry args={[width - 0.08, 0.032, glassDepth]} />
        <meshStandardMaterial color="#dfd6c9" roughness={0.62} metalness={0.06} />
      </mesh>
    </group>
  );
}
