"use client";

type PendantLightModelProps = {
  position?: [number, number, number];
};

export function PendantLightModel({
  position = [0, 2.2, -0.06],
}: PendantLightModelProps) {
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.005, 0.005, 0.44, 12]} />
        <meshStandardMaterial color="#d4cabd" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[0, -0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.16, 0.26, 32, 1, true]} />
        <meshStandardMaterial color="#f8f0e4" roughness={0.9} metalness={0} side={2} />
      </mesh>
      <mesh position={[0, -0.15, 0]}>
        <sphereGeometry args={[0.045, 18, 12]} />
        <meshStandardMaterial
          color="#ffe6be"
          emissive="#ffcc84"
          emissiveIntensity={0.2}
          roughness={0.35}
          metalness={0}
        />
      </mesh>
    </group>
  );
}
