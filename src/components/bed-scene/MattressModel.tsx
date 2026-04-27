"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BED_LENGTH, BED_WIDTH, bedDimensions } from "./bed-dimensions";

function createMattressNormalTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const grid = Math.sin(x * 0.22) * 0.45 + Math.sin(y * 0.22) * 0.45;
      const nx = 128 + grid * 16;
      const ny = 128 + grid * 16;
      img.data[i] = Math.max(0, Math.min(255, nx));
      img.data[i + 1] = Math.max(0, Math.min(255, ny));
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMattressRoughnessTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#bdbdbd";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(90,90,90,0.22)";
  for (let y = 0; y < size; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(80,80,80,0.18)";
  for (let x = 0; x < size; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function MattressModel() {
  const { platformH, fluffH, mattressH } = bedDimensions;
  const matY = platformH + fluffH + mattressH / 2;
  const mattressNormal = useMemo(() => createMattressNormalTexture(), []);
  const mattressRoughness = useMemo(() => createMattressRoughnessTexture(), []);

  useEffect(
    () => () => {
      mattressNormal?.dispose();
      mattressRoughness?.dispose();
    },
    [mattressNormal, mattressRoughness],
  );

  return (
    <RoundedBox
      castShadow
      receiveShadow
      renderOrder={1}
      position={[0, matY, 0.02]}
      args={[BED_WIDTH - 0.06, mattressH, BED_LENGTH - 0.12]}
      radius={0.072}
      smoothness={6}
    >
      <meshStandardMaterial
        color="#f6f4f0"
        roughness={0.72}
        metalness={0.01}
        normalMap={mattressNormal ?? undefined}
        normalScale={new THREE.Vector2(0.28, 0.28)}
        roughnessMap={mattressRoughness ?? undefined}
        polygonOffset
        polygonOffsetFactor={2}
        polygonOffsetUnits={2}
      />
    </RoundedBox>
  );
}
