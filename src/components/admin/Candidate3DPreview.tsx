"use client";

import { BedSceneCanvas } from "@/components/bed-scene/BedSceneContent";

type Candidate3DPreviewProps = {
  textureSrc: string;
  mode: "cover" | "tile" | "layout";
  scale: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  quiltStrength?: "light" | "medium" | "strong";
};

export function Candidate3DPreview({
  textureSrc,
  mode,
  scale,
  offsetX,
  offsetY,
  rotationDeg,
  quiltStrength = "medium",
}: Candidate3DPreviewProps) {
  return (
    <div className="h-56 w-[280px] max-w-full overflow-hidden rounded">
      <BedSceneCanvas
        textureSrc={textureSrc}
        patternScale={scale}
        patternOffsetX={offsetX}
        patternOffsetY={offsetY}
        patternRotationDeg={rotationDeg}
        patternMode={mode}
        quiltStrength={quiltStrength}
        laidOn
        showCover
        cameraPosition={[3.45, 1.55, 3.75]}
        cameraFov={45}
        orbitMinDistance={3.6}
        orbitMaxDistance={7.6}
        orbitTargetZ={0.06}
      />
    </div>
  );
}

