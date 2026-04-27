"use client";

type BenchModelProps = {
  position?: [number, number, number];
  size?: [number, number, number];
};

export function BenchModel({
  position = [0, 0, 1.26],
  size = [1.02, 0.16, 0.36],
}: BenchModelProps) {
  const seatY = 0.34;
  const legY = seatY / 2;
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, seatY, 0]}>
        <boxGeometry args={size} />
        <meshStandardMaterial color="#d9cab7" roughness={0.82} metalness={0.02} />
      </mesh>
      {[-1, 1].flatMap((xSign) =>
        [-1, 1].map((zSign) => (
          <mesh
            key={`${xSign}-${zSign}`}
            castShadow
            position={[xSign * (size[0] / 2 - 0.08), legY, zSign * (size[2] / 2 - 0.08)]}
          >
            <boxGeometry args={[0.055, seatY, 0.055]} />
            <meshStandardMaterial color="#bba48d" roughness={0.56} metalness={0.16} />
          </mesh>
        )),
      )}
    </group>
  );
}
