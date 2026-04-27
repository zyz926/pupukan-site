"use client";

import {
  CuboidCollider,
  RigidBody,
  useRapier,
} from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import {
  ActiveCollisionTypes,
  type ImpulseJoint,
  RigidBodyType,
} from "@dimforge/rapier3d-compat";
import type { ThreeEvent } from "@react-three/fiber";
import { flushSync } from "react-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { useBedInteractionAudio } from "./BedInteractionAudioContext";

type InteractableRigidBodyProps = {
  id: string;
  position: [number, number, number];
  /** 初始欧拉角（弧度），与 Rapier 刚体一致；用于枕头靠姿等 */
  rotation?: [number, number, number];
  collider: [number, number, number];
  /** 碰撞盒相对刚体原点的平移（米） */
  colliderPosition?: [number, number, number];
  mass?: number;
  linearDamping?: number;
  angularDamping?: number;
  throwBoost?: number;
  angularBoost?: number;
  restitution?: number;
  friction?: number;
  /** 开局即为 dynamic，受重力（如枕头落在床垫上） */
  startAsDynamic?: boolean;
  /** Rapier 碰撞/求解分组（如床头柜+台灯互斥，避免 castShape 互相卡死） */
  collisionGroups?: number;
  solverGroups?: number;
  onDragStateChange?: (dragging: boolean) => void;
  children: React.ReactNode;
};

type BodyType = "fixed" | "dynamic";

const TMP_NORMAL = new THREE.Vector3();
const TMP_HIT = new THREE.Vector3();
const TMP_INTERSECTION = new THREE.Vector3();
const TMP_COM = new THREE.Vector3();
const TMP_LOCAL_ANCHOR = new THREE.Vector3();
const TMP_QUAT = new THREE.Quaternion();
const TMP_INV_QUAT = new THREE.Quaternion();

function getAudioContextInstance() {
  const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  return new Ctx();
}

export function InteractableRigidBody({
  id,
  position,
  rotation = [0, 0, 0],
  collider,
  colliderPosition = [0, 0, 0],
  mass = 3,
  linearDamping = 0.28,
  angularDamping = 0.055,
  throwBoost: _throwBoost = 1.45,
  angularBoost: _angularBoost = 0.6,
  restitution = 0.08,
  friction = 0.85,
  startAsDynamic = false,
  collisionGroups,
  solverGroups,
  onDragStateChange,
  children,
}: InteractableRigidBodyProps) {
  void _throwBoost;
  void _angularBoost;

  const { world, rapier } = useRapier();
  const worldRef = useRef(world);
  useLayoutEffect(() => {
    worldRef.current = world;
  }, [world]);

  const rbRef = useRef<RapierRigidBody | null>(null);
  const [bodyType, setBodyType] = useState<BodyType>(() =>
    startAsDynamic ? "dynamic" : "fixed",
  );

  const activePointerId = useRef<number | null>(null);
  const dragPlane = useRef(new THREE.Plane());
  const dragActive = useRef(false);
  const draggingTouchRef = useRef(false);
  const lastMoveAtRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastCollisionSoundAtRef = useRef(0);
  const lastDragSoundAtRef = useRef(0);

  const jointRef = useRef<ImpulseJoint | null>(null);
  const anchorRef = useRef<RapierRigidBody | null>(null);
  const interactionAudio = useBedInteractionAudio();

  const disposeGrab = useCallback(() => {
    const w = worldRef.current;
    const joint = jointRef.current;
    const anchor = anchorRef.current;
    jointRef.current = null;
    anchorRef.current = null;
    if (joint) {
      try {
        if (joint.isValid()) w.removeImpulseJoint(joint, true);
      } catch {
        /* joint / world 可能已随 Physics remount 销毁 */
      }
    }
    if (anchor) {
      try {
        w.removeRigidBody(anchor);
      } catch {
        /* 同上 */
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      disposeGrab();
      audioCtxRef.current?.close().catch(() => {
        /* noop */
      });
      audioCtxRef.current = null;
    };
  }, [disposeGrab]);

  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current) return audioCtxRef.current;
    const ctx = getAudioContextInstance();
    audioCtxRef.current = ctx;
    return ctx;
  }, []);

  const playDragClickSound = useCallback(() => {
    const nowMs = performance.now();
    if (nowMs - lastDragSoundAtRef.current < 260) return;
    lastDragSoundAtRef.current = nowMs;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.03);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.026, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }, [ensureAudioContext]);

  const playCollisionPopSound = useCallback(() => {
    if (interactionAudio && !interactionAudio.canPlayInteractionCollisionAudio()) {
      return;
    }
    const nowMs = performance.now();
    if (nowMs - lastCollisionSoundAtRef.current < 240) return;
    lastCollisionSoundAtRef.current = nowMs;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }, [ensureAudioContext, interactionAudio]);

  const beginDrag = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "touch" && !e.isPrimary) return;
    const rb = rbRef.current;
    if (!rb) return;
    e.stopPropagation();

    activePointerId.current = e.pointerId;
    draggingTouchRef.current = e.pointerType === "touch";
    lastMoveAtRef.current = performance.now();
    dragActive.current = true;
    onDragStateChange?.(true);
    interactionAudio?.armFromUserDrag();
    playDragClickSound();

    flushSync(() => {
      setBodyType("dynamic");
    });
    rb.setBodyType(RigidBodyType.Dynamic, true);

    const tr = rb.translation();
    const rot = rb.rotation();
    TMP_COM.set(tr.x, tr.y, tr.z);
    TMP_QUAT.set(rot.x, rot.y, rot.z, rot.w);
    TMP_INV_QUAT.copy(TMP_QUAT).invert();
    TMP_HIT.copy(e.point);
    TMP_LOCAL_ANCHOR.copy(TMP_HIT).sub(TMP_COM).applyQuaternion(TMP_INV_QUAT);

    const hit = TMP_HIT;
    const anchorDesc = rapier.RigidBodyDesc.kinematicPositionBased().setTranslation(
      hit.x,
      hit.y,
      hit.z,
    );
    const anchor = world.createRigidBody(anchorDesc);
    anchorRef.current = anchor;

    const jointData = rapier.JointData.spherical(
      new rapier.Vector3(
        TMP_LOCAL_ANCHOR.x,
        TMP_LOCAL_ANCHOR.y,
        TMP_LOCAL_ANCHOR.z,
      ),
      new rapier.Vector3(0, 0, 0),
    );
    jointRef.current = world.createImpulseJoint(jointData, rb, anchor, true);

    e.camera.getWorldDirection(TMP_NORMAL).normalize();
    dragPlane.current.setFromNormalAndCoplanarPoint(TMP_NORMAL, TMP_HIT);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e.target as any).setPointerCapture?.(e.pointerId);
  };

  const moveDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActive.current || activePointerId.current !== e.pointerId) return;
    const anchor = anchorRef.current;
    if (!anchor) return;
    e.stopPropagation();
    const now = performance.now();
    if (draggingTouchRef.current && now - lastMoveAtRef.current < 14) return;
    lastMoveAtRef.current = now;

    if (!e.ray.intersectPlane(dragPlane.current, TMP_INTERSECTION)) return;
    anchor.setNextKinematicTranslation({
      x: TMP_INTERSECTION.x,
      y: TMP_INTERSECTION.y,
      z: TMP_INTERSECTION.z,
    });
    anchor.wakeUp();
  };

  const endDrag = (e: ThreeEvent<PointerEvent>) => {
    if (!dragActive.current || activePointerId.current !== e.pointerId) return;
    const rb = rbRef.current;
    if (!rb) return;
    e.stopPropagation();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e.target as any).releasePointerCapture?.(e.pointerId);

    disposeGrab();
    rb.wakeUp();

    dragActive.current = false;
    activePointerId.current = null;
    draggingTouchRef.current = false;
    onDragStateChange?.(false);
  };

  const rigidBodyProps = useMemo(
    () => ({
      type: bodyType,
      colliders: false as const,
      position,
      rotation,
      mass,
      linearDamping,
      angularDamping,
      canSleep: true,
      restitution,
      friction,
      ccd: true,
      softCcdPrediction: 0.045,
      userData: { interactableId: id },
    }),
    [
      angularDamping,
      bodyType,
      friction,
      id,
      linearDamping,
      mass,
      position,
      restitution,
      rotation,
    ],
  );

  return (
    <RigidBody ref={rbRef} {...rigidBodyProps} onCollisionEnter={playCollisionPopSound}>
      <CuboidCollider
        args={collider}
        position={colliderPosition}
        activeCollisionTypes={ActiveCollisionTypes.ALL}
        {...(collisionGroups !== undefined
          ? {
              collisionGroups,
              solverGroups: solverGroups ?? collisionGroups,
            }
          : {})}
      />
      <group
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {children}
      </group>
    </RigidBody>
  );
}
