import {
  BED_LENGTH,
  BED_WIDTH,
  MATTRESS_TOP_Y,
  PILLOW_CENTER_Y,
  PILLOW_CENTER_Z,
  PILLOW_CENTERS_X,
  bedDimensions,
} from "./bed-dimensions";

export type Vec3 = [number, number, number];

export type LayoutNode = {
  position: Vec3;
  size: Vec3;
  /** decor：环境陈设；bed：床体部件（允许彼此重叠，不参与互斥检测） */
  role?: "decor" | "bed";
};

export const ENV_SAFE_GAP = 0.04;

const bedFrontZ = BED_LENGTH / 2;
const bedBackZ = -BED_LENGTH / 2;

const nightstandX = BED_WIDTH / 2 + 0.35;
const nightstandZ = -BED_LENGTH / 2 + 0.22;

const { platformH, fluffH } = bedDimensions;

/** 与 UpholsteredHeadboard 中几何常量一致（用于布局盒） */
const HEADBOARD_PANEL_HEIGHT = 0.55;
const HEADBOARD_PANEL_DEPTH = 0.095;
const HEADBOARD_Z_OFFSET = 0.018;

const extendedHeadboardH = HEADBOARD_PANEL_HEIGHT + MATTRESS_TOP_Y;
const headboardCenterY = extendedHeadboardH / 2;
const headboardZ = -BED_LENGTH / 2 + HEADBOARD_PANEL_DEPTH / 2 + HEADBOARD_Z_OFFSET;

/** 盆栽地面原点（视觉 group 的 y=0 在地面上） */
export const PLANT_VISUAL_POSITION: Vec3 = [
  -(BED_WIDTH / 2 + 0.53),
  0,
  bedBackZ + 0.34,
];

export const ENV_LAYOUT = {
  windowFrame: {
    position: [0, 1.35, -1.155] as Vec3,
    size: [1.62, 0.96, 0.06] as Vec3,
    role: "decor" as const,
  },
  curtain: {
    position: [0, 1.36, -1.13] as Vec3,
    size: [1.86, 1.24, 0.05] as Vec3,
    role: "decor" as const,
  },
  rug: {
    position: [0, 0.006, bedFrontZ + 0.42] as Vec3,
    size: [BED_WIDTH + 0.32, 0.012, 1.1] as Vec3,
    role: "decor" as const,
  },
  /** 整体外包络 AABB 中心（用于无穿模检测）；视觉摆放用 PLANT_VISUAL_POSITION */
  plant: {
    position: [PLANT_VISUAL_POSITION[0], 0.36, PLANT_VISUAL_POSITION[2]] as Vec3,
    size: [0.34, 0.72, 0.34] as Vec3,
    role: "decor" as const,
  },
  nightstand: {
    position: [nightstandX, 0.22, nightstandZ] as Vec3,
    size: [0.42, 0.44, 0.36] as Vec3,
    role: "decor" as const,
  },
  tableLamp: {
    position: [nightstandX, 0.65, nightstandZ] as Vec3,
    size: [0.22, 0.38, 0.22] as Vec3,
    role: "decor" as const,
  },
  wallArt: {
    position: [1.2, 1.5, -1.16] as Vec3,
    size: [0.48, 0.62, 0.04] as Vec3,
    role: "decor" as const,
  },
  bedPlatform: {
    position: [0, (platformH + fluffH) / 2, 0] as Vec3,
    size: [BED_WIDTH + 0.02, platformH + fluffH, BED_LENGTH + 0.02] as Vec3,
    role: "bed" as const,
  },
  headboard: {
    position: [0, headboardCenterY, headboardZ] as Vec3,
    size: [BED_WIDTH, extendedHeadboardH, HEADBOARD_PANEL_DEPTH + 0.04] as Vec3,
    role: "bed" as const,
  },
  pillowLeft: {
    position: [PILLOW_CENTERS_X[0], PILLOW_CENTER_Y, PILLOW_CENTER_Z] as Vec3,
    size: [0.58, 0.13, 0.32] as Vec3,
    role: "bed" as const,
  },
  pillowRight: {
    position: [PILLOW_CENTERS_X[1], PILLOW_CENTER_Y, PILLOW_CENTER_Z] as Vec3,
    size: [0.58, 0.13, 0.32] as Vec3,
    role: "bed" as const,
  },
} as const satisfies Record<string, LayoutNode>;

const BED_CLEARANCE_BOX: LayoutNode = {
  position: [0, MATTRESS_TOP_Y / 2, 0],
  size: [BED_WIDTH + ENV_SAFE_GAP * 2, MATTRESS_TOP_Y + 0.16, BED_LENGTH + ENV_SAFE_GAP * 2],
};

type NamedBox = LayoutNode & { name: string };

function overlapsAxis(aCenter: number, aSize: number, bCenter: number, bSize: number, gap = 0) {
  return Math.abs(aCenter - bCenter) * 2 < aSize + bSize + gap * 2;
}

function overlaps3D(a: LayoutNode, b: LayoutNode, gap = 0) {
  return (
    overlapsAxis(a.position[0], a.size[0], b.position[0], b.size[0], gap) &&
    overlapsAxis(a.position[1], a.size[1], b.position[1], b.size[1], gap) &&
    overlapsAxis(a.position[2], a.size[2], b.position[2], b.size[2], gap)
  );
}

function isBedPart(node: LayoutNode) {
  return node.role === "bed";
}

export function assertEnvironmentNoOverlap() {
  if (process.env.NODE_ENV === "production") return;

  const boxes: NamedBox[] = Object.entries(ENV_LAYOUT).map(([name, node]) => ({
    name,
    ...node,
  }));

  for (let i = 0; i < boxes.length; i += 1) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length; j += 1) {
      const b = boxes[j];
      if (isBedPart(a) && isBedPart(b)) continue;
      const names = new Set([a.name, b.name]);
      if (names.has("windowFrame") && names.has("curtain")) continue;
      if (names.has("nightstand") && names.has("tableLamp")) continue;
      if (overlaps3D(a, b, ENV_SAFE_GAP)) {
        console.warn(`[bed-scene] decor overlap: ${a.name} <-> ${b.name}`);
      }
    }

    const skipBedClearance =
      a.name === "windowFrame" ||
      a.name === "curtain" ||
      a.name === "headboard" ||
      a.name === "bedPlatform" ||
      a.name === "pillowLeft" ||
      a.name === "pillowRight";

    if (!skipBedClearance && overlaps3D(a, BED_CLEARANCE_BOX, ENV_SAFE_GAP)) {
      console.warn(`[bed-scene] decor intersects bed clearance: ${a.name}`);
    }
  }
}
