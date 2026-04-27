"use client";

import { memo } from "react";
import { BedBaseModel } from "./BedBaseModel";
import { MattressModel } from "./MattressModel";
import { PillowPairModel } from "./PillowPairModel";
import { UpholsteredHeadboard } from "./UpholsteredHeadboard";

function SimpleWhiteBedInner({
  textureSrc,
  pillowUsePattern = true,
  omitPillows = false,
}: {
  textureSrc?: string;
  pillowUsePattern?: boolean;
  /** 枕头由物理层单独渲染时设为 true */
  omitPillows?: boolean;
}) {
  return (
    <group position={[0, 0, 0]}>
      <BedBaseModel />
      <MattressModel />
      <UpholsteredHeadboard />
      {!omitPillows ? (
        <PillowPairModel
          key={pillowUsePattern ? `pattern:${textureSrc ?? ""}` : "plain"}
          textureSrc={textureSrc}
          usePattern={pillowUsePattern}
        />
      ) : null}
    </group>
  );
}

export const SimpleWhiteBed = memo(SimpleWhiteBedInner);
