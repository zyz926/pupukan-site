/** 床外轮廓：宽 × 长（米），1.5m × 2.0m */
export const BED_WIDTH = 1.5;
export const BED_LENGTH = 2.2275;

const PLATFORM_H = 0.11;
const FLUFF_H = 0.038;
const MATTRESS_H = 0.22;
const MATTRESS_COLLIDER_EXTRA_H = 0.015;

/** 床垫顶面 Y（米），用于铺被、枕头高度对齐 */
export const MATTRESS_TOP_Y = PLATFORM_H + FLUFF_H + MATTRESS_H;

/** 绗缝床盖实体厚度（米），0.5cm */
export const QUILT_COVER_THICKNESS_M = 0.005;

/** 与 BedCover `restY` 一致：MATTRESS_TOP_Y + QUILT_COVER_THICKNESS_M + 此值 */
export const BED_COVER_GROUP_Y_EPS = 0.006;

/** 与 QuiltClothMesh 挤出厚度一致，用于地面防穿模 */
export const QUILT_MESH_SOLID_THICKNESS_M = 0.022;

export const bedDimensions = {
  platformH: PLATFORM_H,
  fluffH: FLUFF_H,
  mattressH: MATTRESS_H,
} as const;

/** 床架（含绒层）上表面高度，用于床盖与床体防穿透 */
export const BED_BASE_TOP_Y = PLATFORM_H + FLUFF_H;

/** 床垫与 SimpleWhiteBed 中 RoundedBox 一致，用于物理碰撞盒 */
export const MATTRESS_HALF_EXTENTS: [number, number, number] = [
  (BED_WIDTH - 0.06) / 2,
  MATTRESS_H / 2 + MATTRESS_COLLIDER_EXTRA_H,
  (BED_LENGTH - 0.12) / 2,
];

export const MATTRESS_CENTER_Z = 0.02;

/** 席梦思刚体中心（世界坐标） */
export const MATTRESS_RIGID_POSITION: [number, number, number] = [
  0,
  PLATFORM_H + FLUFF_H + MATTRESS_H / 2,
  MATTRESS_CENTER_Z,
];

/**
 * 床架台板 + 绒布层外包络（与 BedBaseModel 主台板/绒层、ENV_LAYOUT.bedPlatform 一致），
 * 用于 Rapier 固定碰撞，避免可抛掷物从床垫外侧与床体网格穿插。
 */
const BED_FRAME_OUTSET_XZ = 0.02;
export const BED_FRAME_HALF_EXTENTS: [number, number, number] = [
  (BED_WIDTH + BED_FRAME_OUTSET_XZ) / 2,
  (PLATFORM_H + FLUFF_H) / 2,
  (BED_LENGTH + BED_FRAME_OUTSET_XZ) / 2,
];
/** 床架碰撞盒中心 Y（台板 + 绒层整体质心高度，底面贴地 y=0） */
export const BED_FRAME_CENTER_Y = BED_FRAME_HALF_EXTENTS[1];

/** 与 UpholsteredHeadboard 中软包深度一致（用于算靠背正面 Z） */
const HEADBOARD_PANEL_DEPTH = 0.095;
const HEADBOARD_Z_OFFSET = 0.018;

/** 软包床头朝床垫一侧的正面世界 Z */
export const HEADBOARD_FRONT_WORLD_Z =
  -BED_LENGTH / 2 + HEADBOARD_Z_OFFSET + HEADBOARD_PANEL_DEPTH;

/** 与 UpholsteredHeadboard 几何包络一致（Rapier 床头碰撞盒） */
const HEADBOARD_PANEL_HEIGHT = 0.55;
export const HEADBOARD_COLLIDER_EXTENDED_H = HEADBOARD_PANEL_HEIGHT + MATTRESS_TOP_Y;
/** 床头 Rapier 盒中心（世界坐标，刚体原点为床组原点时使用） */
export const HEADBOARD_COLLIDER_POSITION: [number, number, number] = [
  0,
  HEADBOARD_COLLIDER_EXTENDED_H / 2,
  -BED_LENGTH / 2 + HEADBOARD_PANEL_DEPTH / 2 + HEADBOARD_Z_OFFSET,
];
export const HEADBOARD_COLLIDER_HALF_EXTENTS: [number, number, number] = [
  BED_WIDTH / 2,
  HEADBOARD_COLLIDER_EXTENDED_H / 2,
  HEADBOARD_PANEL_DEPTH / 2 + 0.02,
];

/**
 * 枕头与 Rapier 盒一致：绕 X 略向后仰，靠在垂直床头上（非“水平碰撞体 + 仅网格旋转”）。
 * 初始位姿由盒半长与倾角算出，使底贴床垫顶、后侧近床头正面。
 */
const PILLOW_HY = 0.065;
const PILLOW_HZ = 0.16;
/** 后仰角（度→弧度），略小于旧版纯视觉 30°，更接近压实后的自然靠姿 */
export const PILLOW_REST_ROTATION_X = (22 * Math.PI) / 180;
const _pillowCos = Math.cos(PILLOW_REST_ROTATION_X);
const _pillowSin = Math.sin(PILLOW_REST_ROTATION_X);
/** 角点 (0,-hy,-hz) 经 Rx 后的局部 Y；取与各角比较后的最小值近似“最低点” */
const PILLOW_MIN_LOCAL_Y = -PILLOW_HY * _pillowCos - PILLOW_HZ * _pillowSin;
/** 最靠床头一侧的局部 Z（负向最大） */
const PILLOW_MIN_LOCAL_Z = -PILLOW_HY * _pillowSin - PILLOW_HZ * _pillowCos;
/**
 * 相对床头碰撞正面的 Z 偏移（米）。略为负值：再向靠背（−Z）靠拢，贴近视觉软包；
 * 开局若有轻微重叠，首帧物理会推开，比“离靠背一大截”更可取。
 */
const PILLOW_HEADBOARD_GAP = -0.022;
const PILLOW_MATTRESS_TOP_GAP = 0.004;

export const PILLOW_CENTER_Y =
  MATTRESS_TOP_Y - PILLOW_MIN_LOCAL_Y + PILLOW_MATTRESS_TOP_GAP;
export const PILLOW_CENTER_Z =
  HEADBOARD_FRONT_WORLD_Z - PILLOW_MIN_LOCAL_Z + PILLOW_HEADBOARD_GAP;

export const PILLOW_HALF_EXTENTS = { x: 0.29, y: PILLOW_HY, z: PILLOW_HZ };
export const PILLOW_CENTERS_X = [-0.34, 0.34] as const;
/** 床盖与枕头 AABB 的额外间隙（米），略收紧使边沿少与枕头“糊在一起” */
export const PILLOW_CLOTH_PAD = 0.007;
/** 床盖质点在枕头区域的下止挡抬高量，与枕头顶留缝、避免与网格穿插 */
export const PILLOW_QUILT_STOP_LIFT_M = 0.0028;
