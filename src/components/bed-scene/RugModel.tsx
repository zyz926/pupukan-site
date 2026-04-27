"use client";

type RugModelProps = {
  position?: [number, number, number];
  size?: [number, number, number];
};

export function RugModel({
  position = [0, 0.006, 1.42],
  size = [1.82, 0.012, 1.1],
}: RugModelProps) {
  return (
    <group position={position}>
      <mesh receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color="#e8dcc8" roughness={0.99} metalness={0} />
      </mesh>
      <mesh position={[0, size[1] * 0.52, 0]}>
        <boxGeometry args={[size[0] * 0.95, size[1] * 0.2, size[2] * 0.95]} />
        <meshStandardMaterial color="#f2eadc" roughness={0.99} metalness={0} />
      </mesh>
    </group>
  );
}
