"use client";

import { Canvas } from "@react-three/fiber";
import { Loader, OrbitControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { Suspense, useState } from "react";
import type { BedScenePerfProfile, BedSceneQualityTier } from "./bed-scene-quality";
import { useBedScenePerfProfile } from "./bed-scene-quality";
import { BedCover } from "./BedCover";
import {
  BED_FRAME_CENTER_Y,
  BED_FRAME_HALF_EXTENTS,
  BED_LENGTH,
  HEADBOARD_COLLIDER_HALF_EXTENTS,
  HEADBOARD_COLLIDER_POSITION,
  MATTRESS_HALF_EXTENTS,
  MATTRESS_RIGID_POSITION,
  MATTRESS_TOP_Y,
} from "./bed-dimensions";
import { AmbientDecorGroup } from "./AmbientDecorGroup";
import { BackWallModel } from "./BackWallModel";
import { BedBaseModel } from "./BedBaseModel";
import { CurtainModel } from "./CurtainModel";
import { WallArtModel } from "./WallArtModel";
import { NightstandModel } from "./NightstandModel";
import { TableLampModel } from "./TableLampModel";
import { MainFloorModel } from "./RoomFloorModels";
import { MattressModel } from "./MattressModel";
import { UpholsteredHeadboard } from "./UpholsteredHeadboard";
import { WindowFrameModel } from "./WindowFrameModel";
import { ENV_LAYOUT, PLANT_VISUAL_POSITION } from "./environment-layout";
import { PlantModel } from "./PlantModel";
import { RoomBoundaryColliders } from "./RoomBoundaryColliders";
import { RugModel } from "./RugModel";
import { InteractableRigidBody } from "./InteractableRigidBody";
import { InteractablePillowPair } from "./InteractablePillowPair";
import { BookshelfModel } from "./BookshelfModel";
import { BedInteractionAudioProvider } from "./BedInteractionAudioContext";

export type BedSceneContentProps = {
  textureSrc: string;
  patternScale?: number;
  patternOffsetX?: number;
  patternOffsetY?: number;
  patternRotationDeg?: number;
  patternMode?: "cover" | "tile" | "layout";
  quiltStrength?: "light" | "medium" | "strong";
  laidOn: boolean;
  /** 为 false 时不渲染 3D 床盖（仅床垫与床品） */
  showCover?: boolean;
  cameraPosition?: [number, number, number];
  cameraFov?: number;
  orbitMinDistance?: number;
  orbitMaxDistance?: number;
  orbitTargetZ?: number;
  enableAmbientDecor?: boolean;
  environmentPreset?: "cozyRich" | "minimal";
  wallArtImageSrc?: string;
  /**
   * 切换花型/重置场景时传入稳定 id，会 remount Physics，陈设与床盖恢复初始位姿。
   * 不传则使用 textureSrc 作为 key。
   */
  physicsResetKey?: string;
  /** 默认 auto：按 CPU/内存/heuristic 分档；可强制指定 */
  qualityTier?: BedSceneQualityTier | "auto";
};

const HEAVY_LINEAR_DAMPING = 0.82;
const HEAVY_ANGULAR_DAMPING = 0.86;
const HEAVY_FRICTION = 0.92;

function Scene({
  textureSrc,
  patternScale = 1,
  patternOffsetX = 0,
  patternOffsetY = 0,
  patternRotationDeg = 0,
  patternMode = "cover",
  quiltStrength = "medium",
  laidOn,
  showCover = true,
  orbitMinDistance = 3.2,
  orbitMaxDistance = 6.2,
  orbitTargetZ = BED_LENGTH * 0.06,
  enableAmbientDecor = true,
  environmentPreset = "cozyRich",
  wallArtImageSrc,
  physicsResetKey,
  perf,
}: BedSceneContentProps & { perf: BedScenePerfProfile }) {
  const orbitTargetY = MATTRESS_TOP_Y * 0.55 + 0.12;
  const roomPreset =
    perf.tier === "low" ? "minimal" : environmentPreset;
  const isCozyRich = roomPreset === "cozyRich";
  const decorOn = enableAmbientDecor && perf.allowAmbientDecor;
  const [orbitEnabled, setOrbitEnabled] = useState(true);

  const nx = ENV_LAYOUT.nightstand.position[0];
  const nz = ENV_LAYOUT.nightstand.position[2];
  const physicsKey = physicsResetKey ?? textureSrc;

  const setDragging = (dragging: boolean) => {
    setOrbitEnabled(!dragging);
  };

  const wf = ENV_LAYOUT.windowFrame;
  const cu = ENV_LAYOUT.curtain;

  return (
    <BedInteractionAudioProvider physicsKey={physicsKey}>
      <color attach="background" args={["#f3eee6"]} />
      <fog attach="fog" args={["#f3eee6", 8, 20]} />
      <hemisphereLight args={["#f9fbff", "#dee4ef", 0.28]} />
      <ambientLight intensity={0.28} color="#fbfcff" />
      <directionalLight
        position={[1.45, 5.15, 0.88]}
        intensity={1.05}
        color="#fffefb"
        castShadow
        shadow-mapSize={[perf.shadowMapSize, perf.shadowMapSize]}
        shadow-camera-far={16}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={2.6}
        shadow-camera-bottom={-2.6}
        shadow-bias={-0.00018}
        shadow-normalBias={0.028}
        shadow-radius={5}
      />
      <directionalLight position={[-1.6, 4.2, -0.8]} intensity={0.08} color="#eef3ff" />
      {isCozyRich ? (
        <>
          <pointLight
            position={[0, 1.86, -0.04]}
            intensity={0.14}
            color="#f6f8ff"
            distance={4.8}
            decay={2}
          />
          <pointLight
            position={[-2.1, 1.2, 1.6]}
            intensity={0.08}
            color="#f3f7ff"
            distance={5.4}
            decay={2}
          />
        </>
      ) : null}

      <BackWallModel />
      <MainFloorModel />

      {decorOn && isCozyRich ? (
        <AmbientDecorGroup omitRugAndPlant omitWindowCurtain />
      ) : null}

      <Suspense fallback={null}>
        <Physics
          key={physicsKey}
          gravity={[0, -9.81, 0]}
          timeStep="vary"
          numSolverIterations={8}
          numInternalPgsIterations={perf.rapierInternalPgs}
          predictionDistance={perf.rapierPredictionDistance}
          maxCcdSubsteps={perf.rapierMaxCcdSubsteps}
          allowedLinearError={0.0008}
        >
          <RoomBoundaryColliders />

          <InteractableRigidBody
            id="bed-frame"
            position={[0, 0, 0]}
            collider={BED_FRAME_HALF_EXTENTS}
            colliderPosition={[0, BED_FRAME_CENTER_Y, 0]}
            mass={220}
            linearDamping={HEAVY_LINEAR_DAMPING}
            angularDamping={HEAVY_ANGULAR_DAMPING}
            friction={HEAVY_FRICTION}
            restitution={0.02}
            onDragStateChange={setDragging}
          >
            <BedBaseModel />
          </InteractableRigidBody>

          <InteractableRigidBody
            id="mattress"
            position={[0, 0, 0]}
            collider={MATTRESS_HALF_EXTENTS}
            colliderPosition={MATTRESS_RIGID_POSITION}
            mass={95}
            linearDamping={HEAVY_LINEAR_DAMPING}
            angularDamping={HEAVY_ANGULAR_DAMPING}
            friction={HEAVY_FRICTION}
            restitution={0.04}
            onDragStateChange={setDragging}
          >
            <MattressModel />
          </InteractableRigidBody>

          <InteractableRigidBody
            id="headboard"
            position={[0, 0, 0]}
            collider={HEADBOARD_COLLIDER_HALF_EXTENTS}
            colliderPosition={HEADBOARD_COLLIDER_POSITION}
            mass={72}
            linearDamping={HEAVY_LINEAR_DAMPING}
            angularDamping={HEAVY_ANGULAR_DAMPING}
            friction={HEAVY_FRICTION}
            restitution={0.03}
            onDragStateChange={setDragging}
          >
            <UpholsteredHeadboard />
          </InteractableRigidBody>

          <InteractablePillowPair
            key={`pillow:${textureSrc}:${showCover ? "1" : "0"}`}
            textureSrc={textureSrc}
            usePattern={showCover}
            patternScale={patternScale}
            patternOffsetX={patternOffsetX}
            patternOffsetY={patternOffsetY}
            patternRotationDeg={patternRotationDeg}
            patternMode={patternMode}
            onDragStateChange={setDragging}
          />

          <InteractableRigidBody
            id="wall-art"
            position={ENV_LAYOUT.wallArt.position}
            collider={[
              ENV_LAYOUT.wallArt.size[0] / 2,
              ENV_LAYOUT.wallArt.size[1] / 2,
              ENV_LAYOUT.wallArt.size[2] / 2,
            ]}
            mass={2.2}
            onDragStateChange={setDragging}
          >
            <WallArtModel imageSrc={wallArtImageSrc} position={[0, 0, 0]} />
          </InteractableRigidBody>

          <InteractableRigidBody
            id="nightstand"
            position={[nx, 0.22, nz]}
            collider={[0.21, 0.22, 0.18]}
            mass={5}
            onDragStateChange={setDragging}
          >
            <group position={[0, -0.22, 0]}>
              <NightstandModel position={[0, 0, 0]} />
            </group>
          </InteractableRigidBody>

          <InteractableRigidBody
            id="table-lamp"
            position={[nx, 0.48, nz]}
            collider={[0.1, 0.11, 0.1]}
            colliderPosition={[0, 0.19, 0]}
            mass={1.6}
            onDragStateChange={setDragging}
          >
            <TableLampModel position={[0, 0, 0]} />
          </InteractableRigidBody>

          <BookshelfModel
            position={[-2.88, 0, -0.82]}
            rotationY={Math.PI / 2}
            idPrefix="room-bookshelf"
            onDragStateChange={setDragging}
          />

          {decorOn && isCozyRich ? (
            <>
              <InteractableRigidBody
                id="window-frame"
                position={wf.position}
                collider={[
                  wf.size[0] / 2,
                  wf.size[1] / 2,
                  wf.size[2] / 2,
                ]}
                mass={28}
                linearDamping={0.75}
                angularDamping={0.78}
                onDragStateChange={setDragging}
              >
                <WindowFrameModel
                  position={[0, 0, 0]}
                  width={wf.size[0]}
                  height={wf.size[1]}
                  depth={wf.size[2]}
                />
              </InteractableRigidBody>
              <InteractableRigidBody
                id="curtain"
                position={cu.position}
                collider={[cu.size[0] / 2, cu.size[1] / 2, Math.max(0.024, cu.size[2] / 2)]}
                mass={14}
                linearDamping={0.65}
                angularDamping={0.7}
                friction={0.55}
                onDragStateChange={setDragging}
              >
                <CurtainModel
                  position={[0, 0, 0]}
                  width={cu.size[0]}
                  height={cu.size[1]}
                />
              </InteractableRigidBody>
              <InteractableRigidBody
                id="plant"
                position={[PLANT_VISUAL_POSITION[0], 0, PLANT_VISUAL_POSITION[2]]}
                collider={[0.16, 0.16, 0.16]}
                colliderPosition={[0, 0.16, 0]}
                mass={2.8}
                onDragStateChange={setDragging}
              >
                <PlantModel position={[0, 0, 0]} />
              </InteractableRigidBody>
              <InteractableRigidBody
                id="rug"
                position={ENV_LAYOUT.rug.position}
                collider={[
                  ENV_LAYOUT.rug.size[0] / 2,
                  ENV_LAYOUT.rug.size[1] / 2,
                  ENV_LAYOUT.rug.size[2] / 2,
                ]}
                mass={0.78}
                linearDamping={0.4}
                angularDamping={0.48}
                restitution={0.22}
                friction={0.52}
                onDragStateChange={setDragging}
              >
                <RugModel position={[0, 0, 0]} size={ENV_LAYOUT.rug.size} />
              </InteractableRigidBody>
            </>
          ) : null}

          {showCover ? (
            <BedCover
              textureSrc={textureSrc}
              patternScale={patternScale}
              patternOffsetX={patternOffsetX}
              patternOffsetY={patternOffsetY}
              patternRotationDeg={patternRotationDeg}
              patternMode={patternMode}
              quiltStrength={quiltStrength}
              laidOn={laidOn}
              onDragStateChange={setDragging}
              clothNx={perf.clothNx}
              clothNz={perf.clothNz}
              clothPbdIterations={perf.clothPbdIterations}
              clothMaxStepDt={perf.clothMaxStepDt}
              clothNormalInterval={perf.clothNormalInterval}
            />
          ) : null}
        </Physics>
      </Suspense>

      <OrbitControls
        enabled={orbitEnabled}
        enablePan={false}
        minPolarAngle={0.45}
        maxPolarAngle={Math.PI / 2 - 0.06}
        minDistance={orbitMinDistance}
        maxDistance={orbitMaxDistance}
        target={[0, orbitTargetY, orbitTargetZ]}
      />
    </BedInteractionAudioProvider>
  );
}

export function BedSceneCanvas(props: BedSceneContentProps) {
  const {
    qualityTier,
    cameraPosition = [2.85, 2.05, 3.05],
    cameraFov = 40,
    ...sceneRest
  } = props;
  const perf = useBedScenePerfProfile(qualityTier);
  return (
    <div className="relative h-full min-h-[320px] w-full rounded-xl bg-zinc-200/60">
      <Loader
        containerStyles={{
          background: "rgba(243, 238, 230, 0.94)",
          borderRadius: 12,
        }}
        innerStyles={{ width: 120 }}
        dataStyles={{ color: "#57534e", fontSize: "0.75rem" }}
      />
      <Canvas
        shadows
        className="rounded-xl"
        dpr={perf.dpr}
        camera={{
          position: cameraPosition,
          fov: cameraFov,
          near: 0.04,
          far: 50,
        }}
        gl={{
          antialias: perf.tier !== "low",
          powerPreference: perf.glPowerPreference,
        }}
      >
        <Scene {...sceneRest} perf={perf} />
      </Canvas>
    </div>
  );
}
