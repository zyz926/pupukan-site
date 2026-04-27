"use client";

type PlantModelProps = {
  position?: [number, number, number];
  scale?: number;
};

export function PlantModel({
  position = [-1.28, 0, -0.68],
  scale = 1,
}: PlantModelProps) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh castShadow receiveShadow position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.16, 0.125, 0.32, 28]} />
        <meshStandardMaterial color="#d5c3ae" roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.104, 0.12, 0.03, 24]} />
        <meshStandardMaterial color="#a47f5f" roughness={0.96} metalness={0} />
      </mesh>
      <mesh castShadow position={[0, 0.48, 0]}>
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshStandardMaterial color="#6e9a63" roughness={0.88} metalness={0} />
      </mesh>
      <mesh castShadow position={[0.09, 0.58, 0.04]}>
        <sphereGeometry args={[0.085, 18, 12]} />
        <meshStandardMaterial color="#769f69" roughness={0.88} metalness={0} />
      </mesh>
      <mesh castShadow position={[-0.09, 0.56, -0.02]}>
        <sphereGeometry args={[0.08, 18, 12]} />
        <meshStandardMaterial color="#68915c" roughness={0.88} metalness={0} />
      </mesh>
    </group>
  );
}
