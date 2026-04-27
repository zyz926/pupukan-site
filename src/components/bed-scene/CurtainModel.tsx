"use client";

type CurtainModelProps = {
  position?: [number, number, number];
  width?: number;
  height?: number;
};

export function CurtainModel({
  position = [0, 1.36, -1.13],
  width = 1.86,
  height = 1.24,
}: CurtainModelProps) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2 + 0.06, 0.01]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, width, 24]} />
        <meshStandardMaterial color="#d2c6b5" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[-width * 0.23, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.46, height, 0.032]} />
        <meshStandardMaterial color="#f3eadf" roughness={0.92} metalness={0} />
      </mesh>
      <mesh position={[width * 0.23, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width * 0.46, height, 0.032]} />
        <meshStandardMaterial color="#efe5d8" roughness={0.92} metalness={0} />
      </mesh>
      <mesh position={[0, -height * 0.18, 0.018]} castShadow>
        <boxGeometry args={[width * 0.28, 0.045, 0.03]} />
        <meshStandardMaterial color="#d7cab8" roughness={0.65} metalness={0.08} />
      </mesh>
    </group>
  );
}
