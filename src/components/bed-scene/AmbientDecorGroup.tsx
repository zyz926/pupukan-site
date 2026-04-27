"use client";

import { useEffect } from "react";
import { CurtainModel } from "./CurtainModel";
import { PlantModel } from "./PlantModel";
import { RugModel } from "./RugModel";
import { WindowFrameModel } from "./WindowFrameModel";
import {
  assertEnvironmentNoOverlap,
  ENV_LAYOUT,
  PLANT_VISUAL_POSITION,
} from "./environment-layout";

type AmbientDecorGroupProps = {
  /** 地毯与盆栽由物理层 InteractableRigidBody 渲染时设为 true，避免重复网格 */
  omitRugAndPlant?: boolean;
  /** 窗户与窗帘由物理层渲染时设为 true */
  omitWindowCurtain?: boolean;
};

export function AmbientDecorGroup({
  omitRugAndPlant = false,
  omitWindowCurtain = false,
}: AmbientDecorGroupProps) {
  useEffect(() => {
    assertEnvironmentNoOverlap();
  }, []);

  return (
    <group>
      {!omitWindowCurtain ? (
        <>
          <WindowFrameModel
            position={ENV_LAYOUT.windowFrame.position}
            width={ENV_LAYOUT.windowFrame.size[0]}
            height={ENV_LAYOUT.windowFrame.size[1]}
            depth={ENV_LAYOUT.windowFrame.size[2]}
          />
          <CurtainModel
            position={ENV_LAYOUT.curtain.position}
            width={ENV_LAYOUT.curtain.size[0]}
            height={ENV_LAYOUT.curtain.size[1]}
          />
        </>
      ) : null}
      {!omitRugAndPlant ? (
        <>
          <RugModel position={ENV_LAYOUT.rug.position} size={ENV_LAYOUT.rug.size} />
          <PlantModel position={PLANT_VISUAL_POSITION} />
        </>
      ) : null}
    </group>
  );
}
