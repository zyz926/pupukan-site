"use client";

import { InteractableRigidBody } from "./InteractableRigidBody";

type BookshelfModelProps = {
  position?: [number, number, number];
  rotationY?: number;
  onDragStateChange?: (dragging: boolean) => void;
  idPrefix?: string;
};

type BookSpec = {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  mass: number;
};

const SHELF_LAYER_SIZE: [number, number, number] = [0.62, 0.045, 0.22];
const SHELF_LAYER_COLLIDER: [number, number, number] = [0.31, 0.0225, 0.11];

const BOOKS: BookSpec[] = [
  {
    id: "book-red-a",
    position: [-0.27, 0.37, 0.0],
    size: [0.045, 0.19, 0.12],
    color: "#ef4444",
    mass: 0.24,
  },
  {
    id: "book-blue-a",
    position: [-0.225, 0.37, 0.0],
    size: [0.04, 0.18, 0.12],
    color: "#3b82f6",
    mass: 0.22,
  },
  {
    id: "book-yellow-a",
    position: [-0.185, 0.37, 0.0],
    size: [0.035, 0.17, 0.11],
    color: "#facc15",
    mass: 0.2,
  },
  {
    id: "book-orange-a",
    position: [-0.148, 0.37, 0.0],
    size: [0.038, 0.16, 0.11],
    color: "#fb923c",
    mass: 0.22,
  },
  {
    id: "book-green-a",
    position: [-0.265, 0.69, 0.0],
    size: [0.043, 0.17, 0.11],
    color: "#22c55e",
    mass: 0.21,
  },
  {
    id: "book-purple-a",
    position: [-0.222, 0.69, 0.0],
    size: [0.05, 0.2, 0.12],
    color: "#a855f7",
    mass: 0.26,
  },
  {
    id: "book-cyan-a",
    position: [-0.172, 0.69, 0.0],
    size: [0.032, 0.15, 0.1],
    color: "#06b6d4",
    mass: 0.18,
  },
  {
    id: "book-slate-a",
    position: [-0.14, 0.69, 0.0],
    size: [0.03, 0.145, 0.1],
    color: "#64748b",
    mass: 0.16,
  },
  {
    id: "book-cyan-b",
    position: [-0.268, 1.01, 0.0],
    size: [0.042, 0.16, 0.1],
    color: "#06b6d4",
    mass: 0.2,
  },
  {
    id: "book-red-b",
    position: [-0.226, 1.01, 0.0],
    size: [0.036, 0.17, 0.1],
    color: "#ef4444",
    mass: 0.2,
  },
  {
    id: "book-blue-b",
    position: [-0.19, 1.01, 0.0],
    size: [0.032, 0.15, 0.1],
    color: "#2563eb",
    mass: 0.18,
  },
  {
    id: "book-yellow-b",
    position: [-0.158, 1.01, 0.0],
    size: [0.03, 0.145, 0.1],
    color: "#eab308",
    mass: 0.16,
  },
];

export function BookshelfModel({
  position = [2.05, 0, -0.22],
  rotationY = 0,
  onDragStateChange,
  idPrefix = "bookshelf",
}: BookshelfModelProps) {
  const shelfLayerY = [0.26, 0.58, 0.9];

  return (
    <group position={position} rotation-y={rotationY}>
      {/* Frame itself is draggable as one interactable rigid body. */}
      <InteractableRigidBody
        id={`${idPrefix}-frame`}
        position={[0, 0.64, 0]}
        collider={[0.33, 0.64, 0.01]}
        colliderPosition={[0, 0, -0.11]}
        mass={6.2}
        linearDamping={0.2}
        angularDamping={0.16}
        restitution={0.03}
        friction={0.78}
        onDragStateChange={onDragStateChange}
      >
        <group>
          <mesh castShadow receiveShadow position={[0, 0, -0.11]}>
            <boxGeometry args={[0.66, 1.28, 0.02]} />
            <meshStandardMaterial color="#dfd3c3" roughness={0.76} metalness={0.03} />
          </mesh>
          <mesh castShadow receiveShadow position={[-0.32, 0, 0]}>
            <boxGeometry args={[0.03, 1.28, 0.22]} />
            <meshStandardMaterial color="#d7c6b2" roughness={0.78} metalness={0.02} />
          </mesh>
          <mesh castShadow receiveShadow position={[0.32, 0, 0]}>
            <boxGeometry args={[0.03, 1.28, 0.22]} />
            <meshStandardMaterial color="#d7c6b2" roughness={0.78} metalness={0.02} />
          </mesh>
        </group>
      </InteractableRigidBody>

      {shelfLayerY.map((y, idx) => (
        <InteractableRigidBody
          key={`${idPrefix}-layer-${idx + 1}`}
          id={`${idPrefix}-layer-${idx + 1}`}
          position={[0, y, 0]}
          collider={SHELF_LAYER_COLLIDER}
          mass={1.6}
          linearDamping={0.22}
          angularDamping={0.16}
          restitution={0.05}
          friction={0.72}
          onDragStateChange={onDragStateChange}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={SHELF_LAYER_SIZE} />
            <meshStandardMaterial color="#eadfce" roughness={0.7} metalness={0.04} />
          </mesh>
        </InteractableRigidBody>
      ))}

      {BOOKS.map((book) => (
        <InteractableRigidBody
          key={`${idPrefix}-${book.id}`}
          id={`${idPrefix}-${book.id}`}
          position={book.position}
          collider={[book.size[0] / 2, book.size[1] / 2, book.size[2] / 2]}
          mass={book.mass}
          linearDamping={0.1}
          angularDamping={0.08}
          restitution={0.06}
          friction={0.64}
          startAsDynamic
          onDragStateChange={onDragStateChange}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={book.size} />
            <meshStandardMaterial color={book.color} roughness={0.56} metalness={0.06} />
          </mesh>
        </InteractableRigidBody>
      ))}
    </group>
  );
}

