"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import {
  buildPerimeterIndices,
  createBindingEdgeGeometry,
  updateBindingEdgeGeometry,
} from "./quilt-binding-edge";
import { QUILT_MESH_SOLID_THICKNESS_M } from "./bed-dimensions";
import { QuiltClothSim } from "./quilt-cloth-sim";

/** 默认分辨率（高画质）；实际由 BedScene 按设备档位覆盖 */
const DEFAULT_CLOTH_NX = 30;
const DEFAULT_CLOTH_NZ = 30;
const THROW_PARTICLE_CAPACITY = 28;

const BINDING_TINT = new THREE.Color("#b8aa9a");
const FALLBACK_BACK_COLOR = "#efe3d4";

function syncPointerNdc(
  e: Pick<PointerEvent, "clientX" | "clientY">,
  canvas: HTMLElement,
  out: THREE.Vector2,
) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  out.set(x, y);
}

function nearestClothParticleIndex(
  sim: QuiltClothSim,
  lx: number,
  ly: number,
  lz: number,
): number {
  let bestI = 0;
  let best = Infinity;
  for (let i = 0; i < sim.count; i++) {
    const ddx = sim.pos[i * 3] - lx;
    const ddy = sim.pos[i * 3 + 1] - ly;
    const ddz = sim.pos[i * 3 + 2] - lz;
    const d = ddx * ddx + ddy * ddy + ddz * ddz;
    if (d < best) {
      best = d;
      bestI = i;
    }
  }
  return bestI;
}

function resolveGrabCenterParticle(
  e: ThreeEvent<PointerEvent>,
  sim: QuiltClothSim,
  mainClothMesh: THREE.Mesh,
  scratch: THREE.Vector3,
): number {
  const onMainQuiltMesh = e.object === mainClothMesh;
  const fa = e.face?.a;
  if (
    onMainQuiltMesh &&
    e.uv !== undefined &&
    fa !== undefined &&
    fa < sim.count
  ) {
    const u = e.uv.x;
    const v = e.uv.y;
    const nx = sim.nx;
    const nz = sim.nz;
    const ix = Math.min(nx - 1, Math.max(0, Math.round(u * (nx - 1))));
    const iz = Math.min(nz - 1, Math.max(0, Math.round((1 - v) * (nz - 1))));
    return iz * nx + ix;
  }
  if (
    onMainQuiltMesh &&
    fa !== undefined &&
    fa >= sim.count &&
    fa < sim.count * 2
  ) {
    return fa - sim.count;
  }
  scratch.copy(e.point);
  mainClothMesh.worldToLocal(scratch);
  return nearestClothParticleIndex(sim, scratch.x, scratch.y, scratch.z);
}

/** 从花型贴图采样平均色，作为背面纯色（与正面整体色相接近） */
function sampleBackingColorFromMap(texture: THREE.Texture): THREE.Color {
  const img = texture.image as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | OffscreenCanvas
    | undefined;
  if (!img || !("width" in img) || !img.width) {
    return new THREE.Color(FALLBACK_BACK_COLOR);
  }

  const canvas = document.createElement("canvas");
  const sampleW = 48;
  const sampleH = 48;
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new THREE.Color(FALLBACK_BACK_COLOR);

  try {
    ctx.drawImage(img as CanvasImageSource, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 8) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n += 1;
    }
    if (n === 0) return new THREE.Color(FALLBACK_BACK_COLOR);
    r /= n;
    g /= n;
    b /= n;
    const c = new THREE.Color(r / 255, g / 255, b / 255);
    // 背面略提亮，更接近里布纯色观感
    c.lerp(new THREE.Color("#ffffff"), 0.08);
    return c;
  } catch {
    return new THREE.Color(FALLBACK_BACK_COLOR);
  }
}
type QuiltClothMeshProps = {
  map: THREE.Texture;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  quiltStrength?: "light" | "medium" | "strong";
  laidOn: boolean;
  onDragStateChange?: (dragging: boolean) => void;
  clothNx?: number;
  clothNz?: number;
  clothPbdIterations?: number;
  clothMaxStepDt?: number;
  /** 每 N 帧计算一次顶点法线（1=每帧） */
  clothNormalInterval?: number;
};

type ThrowParticle = {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
};

export function QuiltClothMesh({
  map,
  normalMap,
  roughnessMap,
  quiltStrength = "medium",
  laidOn,
  onDragStateChange,
  clothNx = DEFAULT_CLOTH_NX,
  clothNz = DEFAULT_CLOTH_NZ,
  clothPbdIterations,
  clothMaxStepDt,
  clothNormalInterval = 1,
}: QuiltClothMeshProps) {
  const pathname = usePathname();
  const simRef = useRef<QuiltClothSim | null>(null);
  const normalScaleCloth = useMemo(() => {
    const mul = quiltStrength === "light" ? 0.82 : quiltStrength === "strong" ? 1.24 : 1;
    return new THREE.Vector2(0.66 * mul, 0.66 * mul);
  }, [quiltStrength]);
  const normalScaleBinding = useMemo(() => {
    const mul = quiltStrength === "light" ? 0.84 : quiltStrength === "strong" ? 1.14 : 1;
    return new THREE.Vector2(0.46 * mul, 0.46 * mul);
  }, [quiltStrength]);
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const bottomMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const bindingMaterialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const [backingColor, setBackingColor] = useState(FALLBACK_BACK_COLOR);
  const prevLaidOn = useRef(laidOn);
  const routeResetStateRef = useRef<{
    phase: "idle" | "dropping" | "rising";
    timer: number;
  }>({ phase: "idle", timer: 0 });
  const { camera, gl } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const activePointerIdRef = useRef<number | null>(null);
  const dragSamplesRef = useRef<Array<{ t: number; p: THREE.Vector3 }>>([]);
  const forceSimWhilePointerRef = useRef(false);
  const clothDragPlaneRef = useRef(new THREE.Plane());
  const grabCenterParticleRef = useRef(0);
  const pointerNdcRef = useRef(new THREE.Vector2());
  const tmpLocalPoint = useRef(new THREE.Vector3());
  const tmpWorldTarget = useRef(new THREE.Vector3());
  const tmpWorldVel = useRef(new THREE.Vector3());
  const tmpLocalVel = useRef(new THREE.Vector3());
  const tmpQuat = useRef(new THREE.Quaternion());
  const normalFrameRef = useRef(0);
  const throwParticlesRef = useRef<ThrowParticle[]>([]);
  const throwParticleGeometryRef = useRef<THREE.BufferGeometry>(null);
  const throwParticleMaterialRef = useRef<THREE.PointsMaterial>(null);
  const throwParticlePosBufferRef = useRef<Float32Array>(
    new Float32Array(THROW_PARTICLE_CAPACITY * 3),
  );
  const throwParticleColorBufferRef = useRef<Float32Array>(
    new Float32Array(THROW_PARTICLE_CAPACITY * 3),
  );
  const throwSpawnVelocityRef = useRef(new THREE.Vector3());
  const throwSpawnDirRef = useRef(new THREE.Vector3());
  const throwSpawnPosRef = useRef(new THREE.Vector3());

  const IMPULSE_RELEASE = 0.078;
  const THROW_PARTICLE_GRAVITY = -2.8;
  const THROW_PARTICLE_DRAG = 0.88;

  const emitThrowParticles = (
    origin: THREE.Vector3,
    worldVx: number,
    worldVy: number,
    worldVz: number,
  ) => {
    const speed = Math.hypot(worldVx, worldVy, worldVz);
    if (speed < 0.95) return;
    const particles = throwParticlesRef.current;
    throwSpawnVelocityRef.current
      .set(worldVx, worldVy, worldVz)
      .multiplyScalar(0.045);
    const count = Math.min(
      THROW_PARTICLE_CAPACITY - particles.length,
      8 + Math.floor(Math.min(10, speed * 1.8)),
    );
    if (count <= 0) return;
    for (let i = 0; i < count; i++) {
      throwSpawnDirRef.current
        .set(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(0.08 + Math.random() * 0.06);
      throwSpawnPosRef.current
        .copy(origin)
        .addScaledVector(throwSpawnDirRef.current, 0.03 + Math.random() * 0.03);
      particles.push({
        pos: throwSpawnPosRef.current.clone(),
        vel: throwSpawnDirRef.current
          .clone()
          .add(throwSpawnVelocityRef.current)
          .multiplyScalar(0.55 + Math.random() * 0.5),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.22,
      });
    }
  };

  const effectivePbdIterations = clothPbdIterations ?? 14;
  const effectiveMaxStepDt = clothMaxStepDt ?? 1 / 36;

  const sim = useMemo(
    () =>
      new QuiltClothSim(clothNx, clothNz, {
        pbdIterations: effectivePbdIterations,
        maxStepDt: effectiveMaxStepDt,
      }),
    [clothNx, clothNz, effectivePbdIterations, effectiveMaxStepDt],
  );
  const perimeter = useMemo(
    () => buildPerimeterIndices(clothNx, clothNz),
    [clothNx, clothNz],
  );
  const bindingGeometry = useMemo(() => {
    return createBindingEdgeGeometry(perimeter.length);
  }, [perimeter]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = sim.count;
    const solidCount = count * 2;
    const pos = new Float32Array(solidCount * 3);
    for (let i = 0; i < count; i++) {
      const x = sim.pos[i * 3];
      const y = sim.pos[i * 3 + 1];
      const z = sim.pos[i * 3 + 2];
      // top
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      // bottom
      const bi = i + count;
      pos[bi * 3] = x;
      pos[bi * 3 + 1] = y - QUILT_MESH_SOLID_THICKNESS_M;
      pos[bi * 3 + 2] = z;
    }
    const uv = new Float32Array(solidCount * 2);
    for (let iz = 0; iz < clothNz; iz++) {
      for (let ix = 0; ix < clothNx; ix++) {
        const i = iz * clothNx + ix;
        const u = ix / (clothNx - 1);
        const v = 1 - iz / (clothNz - 1);
        uv[i * 2] = u;
        uv[i * 2 + 1] = v;
        const bi = i + count;
        uv[bi * 2] = u;
        uv[bi * 2 + 1] = v;
      }
    }
    const topIdx: number[] = [];
    for (let iz = 0; iz < clothNz - 1; iz++) {
      for (let ix = 0; ix < clothNx - 1; ix++) {
        const a = iz * clothNx + ix;
        const b = a + 1;
        const c = a + clothNx;
        const d = c + 1;
        topIdx.push(a, b, c, b, d, c);
      }
    }
    const idx: number[] = [];
    idx.push(...topIdx);
    // bottom (reverse winding)
    for (let i = 0; i < topIdx.length; i += 3) {
      const a = topIdx[i] + count;
      const b = topIdx[i + 1] + count;
      const c = topIdx[i + 2] + count;
      idx.push(c, b, a);
    }
    // side walls around perimeter
    for (let s = 0; s < perimeter.length; s++) {
      const a = perimeter[s];
      const b = perimeter[(s + 1) % perimeter.length];
      const ab = a + count;
      const bb = b + count;
      idx.push(a, b, ab);
      idx.push(b, bb, ab);
    }

    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.clearGroups();
    geo.addGroup(0, topIdx.length, 0);
    geo.addGroup(topIdx.length, idx.length - topIdx.length, 1);
    geo.computeVertexNormals();
    return geo;
  }, [perimeter, sim, clothNx, clothNz]);

  useEffect(() => {
    simRef.current = sim;
    return () => {
      simRef.current = null;
    };
  }, [sim]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      bindingGeometry.dispose();
    };
  }, [geometry, bindingGeometry]);

  useEffect(() => {
    if (laidOn && !prevLaidOn.current) {
      simRef.current?.reset();
    }
    prevLaidOn.current = laidOn;
  }, [laidOn]);

  useEffect(() => {
    if (!laidOn) return;
    simRef.current?.reset();
    routeResetStateRef.current = {
      phase: "dropping",
      timer: 0.15,
    };
  }, [pathname, laidOn]);

  useFrame((_, delta) => {
    const sim = simRef.current;
    const geo = meshRef.current?.geometry;
    const clothMesh = meshRef.current;
    if (!sim || !geo || !clothMesh) return;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const routeReset = routeResetStateRef.current;
    let effectiveLaidOn = laidOn;
    if (routeReset.phase !== "idle") {
      routeReset.timer -= delta;
      if (routeReset.phase === "dropping" && routeReset.timer <= 0) {
        routeReset.phase = "rising";
        routeReset.timer = 0.25;
      } else if (routeReset.phase === "rising" && routeReset.timer <= 0) {
        routeReset.phase = "idle";
      }
      effectiveLaidOn = routeReset.phase === "rising";
    }

    const runSim = effectiveLaidOn || forceSimWhilePointerRef.current;
    if (runSim && activePointerIdRef.current !== null) {
      raycasterRef.current.setFromCamera(pointerNdcRef.current, camera);
      if (
        raycasterRef.current.ray.intersectPlane(
          clothDragPlaneRef.current,
          tmpWorldTarget.current,
        )
      ) {
        tmpLocalPoint.current.copy(tmpWorldTarget.current);
        clothMesh.worldToLocal(tmpLocalPoint.current);
        sim.setHardFollowTarget(
          grabCenterParticleRef.current,
          tmpLocalPoint.current.x,
          tmpLocalPoint.current.y,
          tmpLocalPoint.current.z,
        );
      }
    }

    if (runSim) {
      sim.step(delta);
      const count = sim.count;
      for (let i = 0; i < count; i++) {
        const x = sim.pos[i * 3];
        const y = sim.pos[i * 3 + 1];
        const z = sim.pos[i * 3 + 2];
        posArr[i * 3] = x;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = z;
        const bi = i + count;
        posArr[bi * 3] = x;
        posArr[bi * 3 + 1] = y - QUILT_MESH_SOLID_THICKNESS_M;
        posArr[bi * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
      normalFrameRef.current += 1;
      const nInt = Math.max(1, clothNormalInterval);
      if (normalFrameRef.current % nInt === 0) {
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
      }
    }
    updateBindingEdgeGeometry(bindingGeometry, posArr, perimeter);

    const particleGeometry = throwParticleGeometryRef.current;
    if (!particleGeometry) return;
    const particles = throwParticlesRef.current;
    const posBuffer = throwParticlePosBufferRef.current;
    const colorBuffer = throwParticleColorBufferRef.current;
    let alive = 0;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.life += delta;
      if (p.life >= p.maxLife) continue;
      const t = p.life / p.maxLife;
      p.vel.y += THROW_PARTICLE_GRAVITY * delta;
      p.vel.multiplyScalar(1 - (1 - THROW_PARTICLE_DRAG) * Math.min(1, delta * 30));
      p.pos.addScaledVector(p.vel, delta);
      const base = alive * 3;
      posBuffer[base] = p.pos.x;
      posBuffer[base + 1] = p.pos.y;
      posBuffer[base + 2] = p.pos.z;
      const glow = 1 - t;
      colorBuffer[base] = 0.98 * glow;
      colorBuffer[base + 1] = 0.9 * glow;
      colorBuffer[base + 2] = 0.84 * glow;
      alive++;
    }
    particles.splice(0, particles.length, ...particles.filter((p) => p.life < p.maxLife));
    particleGeometry.setDrawRange(0, alive);
    const particlePosAttr = particleGeometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const colorAttr = particleGeometry.getAttribute("color") as THREE.BufferAttribute;
    particlePosAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    if (throwParticleMaterialRef.current) {
      throwParticleMaterialRef.current.opacity = alive > 0 ? 0.56 : 0;
    }
  });

  /** 动态切换整套材质贴图 */
  const updateMaterial = ({
    map: nextMap,
    normalMap: nextNormalMap,
    roughnessMap: nextRoughnessMap,
  }: {
    map: THREE.Texture;
    normalMap: THREE.Texture | null;
    roughnessMap: THREE.Texture | null;
  }) => {
    const m = materialRef.current;
    const bm = bindingMaterialRef.current;
    if (!m) return;
    m.map = nextMap;
    m.normalMap = nextNormalMap;
    m.roughnessMap = nextRoughnessMap;
    m.needsUpdate = true;
    if (bm) {
      bm.map = nextMap;
      bm.normalMap = nextNormalMap ?? null;
      bm.roughnessMap = nextRoughnessMap ?? null;
      bm.needsUpdate = true;
    }
  };

  useEffect(() => {
    updateMaterial({ map, normalMap, roughnessMap });
  }, [map, normalMap, roughnessMap]);

  useEffect(() => {
    const apply = () => {
      const next = sampleBackingColorFromMap(map);
      const hex = `#${next.getHexString()}`;
      setBackingColor(hex);
      if (bottomMaterialRef.current) {
        bottomMaterialRef.current.color.copy(next);
        bottomMaterialRef.current.needsUpdate = true;
      }
    };

    const img = map.image as HTMLImageElement | undefined;
    if (img && "complete" in img && !img.complete) {
      const onLoad = () => {
        apply();
        img.removeEventListener("load", onLoad);
      };
      img.addEventListener("load", onLoad);
      return () => img.removeEventListener("load", onLoad);
    }

    apply();
    return undefined;
  }, [map]);

  const applyClothImpulseFromWorldPoint = (
    worldPoint: THREE.Vector3,
    worldVx: number,
    worldVy: number,
    worldVz: number,
    scale: number,
    radius: number,
  ) => {
    const clothMesh = meshRef.current;
    const sim = simRef.current;
    if (!clothMesh || !sim) return;
    tmpLocalPoint.current.copy(worldPoint);
    clothMesh.worldToLocal(tmpLocalPoint.current);
    tmpWorldVel.current.set(worldVx, worldVy, worldVz);
    clothMesh.getWorldQuaternion(tmpQuat.current);
    tmpQuat.current.invert();
    tmpLocalVel.current.copy(tmpWorldVel.current).applyQuaternion(tmpQuat.current);
    tmpLocalVel.current.multiplyScalar(scale);
    sim.impulseAtLocalPoint(
      tmpLocalPoint.current.x,
      tmpLocalPoint.current.y,
      tmpLocalPoint.current.z,
      tmpLocalVel.current.x,
      tmpLocalVel.current.y,
      tmpLocalVel.current.z,
      radius,
    );
  };

  const onClothPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "touch" && !e.isPrimary) return;
    e.stopPropagation();
    const clothMesh = meshRef.current;
    const sim = simRef.current;
    if (!clothMesh || !sim) return;
    syncPointerNdc(e.nativeEvent, gl.domElement, pointerNdcRef.current);
    e.camera.getWorldDirection(tmpWorldVel.current).normalize();
    clothDragPlaneRef.current.setFromNormalAndCoplanarPoint(
      tmpWorldVel.current,
      e.point,
    );
    grabCenterParticleRef.current = resolveGrabCenterParticle(
      e,
      sim,
      clothMesh,
      tmpLocalPoint.current,
    );
    tmpLocalPoint.current.copy(e.point);
    clothMesh.worldToLocal(tmpLocalPoint.current);
    sim.setHardFollowTarget(
      grabCenterParticleRef.current,
      tmpLocalPoint.current.x,
      tmpLocalPoint.current.y,
      tmpLocalPoint.current.z,
    );
    sim.dragLiftActive = true;
    forceSimWhilePointerRef.current = true;
    activePointerIdRef.current = e.pointerId;
    dragSamplesRef.current = [{ t: performance.now(), p: e.point.clone() }];
    onDragStateChange?.(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e.target as any).setPointerCapture?.(e.pointerId);
  };

  const onClothPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    syncPointerNdc(e.nativeEvent, gl.domElement, pointerNdcRef.current);
    const now = performance.now();
    const samples = dragSamplesRef.current;
    const current = e.point.clone();
    samples.push({ t: now, p: current });
    const keepAfter = now - 140;
    dragSamplesRef.current = samples.filter((s) => s.t >= keepAfter);
  };

  const onClothPointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const samples = dragSamplesRef.current;
    if (samples.length >= 2) {
      const a = samples[samples.length - 2];
      const b = samples[samples.length - 1];
      const dt = Math.max(1 / 120, (b.t - a.t) / 1000);
      const vx = (b.p.x - a.p.x) / dt;
      const vy = (b.p.y - a.p.y) / dt;
      const vz = (b.p.z - a.p.z) / dt;
      applyClothImpulseFromWorldPoint(b.p, vx, vy, vz, IMPULSE_RELEASE, 0.34);
      emitThrowParticles(b.p, vx, vy, vz);
    }
    activePointerIdRef.current = null;
    forceSimWhilePointerRef.current = false;
    if (simRef.current) {
      simRef.current.dragLiftActive = false;
      simRef.current.clearHardFollow();
    }
    dragSamplesRef.current = [];
    onDragStateChange?.(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e.target as any).releasePointerCapture?.(e.pointerId);
  };

  return (
    <group>
      <mesh
        ref={meshRef}
        castShadow
        renderOrder={3}
        geometry={geometry}
        frustumCulled={false}
        onPointerDown={onClothPointerDown}
        onPointerMove={onClothPointerMove}
        onPointerUp={onClothPointerUp}
        onPointerCancel={onClothPointerUp}
      >
        <meshPhysicalMaterial
          attach="material-0"
          ref={materialRef}
          map={map}
          normalMap={normalMap ?? undefined}
          roughnessMap={roughnessMap ?? undefined}
          normalScale={normalScaleCloth}
          roughness={0.62}
          metalness={0.02}
          sheen={0.24}
          sheenRoughness={0.86}
          sheenColor="#f4ece2"
          clearcoat={0.05}
          clearcoatRoughness={0.95}
          side={THREE.DoubleSide}
          depthWrite
        />
        <meshStandardMaterial
          attach="material-1"
          ref={bottomMaterialRef}
          color={backingColor}
          roughness={0.88}
          metalness={0}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
          depthWrite
        />
      </mesh>
      <mesh
        castShadow
        renderOrder={4}
        geometry={bindingGeometry}
        frustumCulled={false}
        onPointerDown={onClothPointerDown}
        onPointerMove={onClothPointerMove}
        onPointerUp={onClothPointerUp}
        onPointerCancel={onClothPointerUp}
      >
        <meshPhysicalMaterial
          ref={bindingMaterialRef}
          map={map}
          normalMap={normalMap ?? undefined}
          roughnessMap={roughnessMap ?? undefined}
          color={BINDING_TINT}
          normalScale={normalScaleBinding}
          roughness={0.76}
          metalness={0.01}
          sheen={0.18}
          sheenRoughness={0.9}
          sheenColor="#efe4d6"
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
          depthWrite
        />
      </mesh>
      <points renderOrder={6} frustumCulled={false}>
        <bufferGeometry ref={throwParticleGeometryRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[throwParticlePosBufferRef.current, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[throwParticleColorBufferRef.current, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={throwParticleMaterialRef}
          size={0.032}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexColors
        />
      </points>
    </group>
  );
}
