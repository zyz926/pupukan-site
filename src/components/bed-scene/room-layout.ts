/**
 * 与 BackWallModel 对齐的房间尺寸（米）：后墙 + 与墙等宽的地面区域。
 */
export const ROOM_WALL_Z = -1.18;
export const ROOM_WALL_HALF_WIDTH = 6.5 / 2;
export const ROOM_WALL_HEIGHT = 3.4;
export const ROOM_WALL_CENTER_Y = 1.1;
/** 地面从后墙向房间前方 (+Z) 延伸长度 */
export const ROOM_FLOOR_DEPTH = 6.2;
/** 地面平面中心 Z（与裁剪后地板视觉一致） */
export const ROOM_FLOOR_CENTER_Z = ROOM_WALL_Z + ROOM_FLOOR_DEPTH / 2;
/** 前侧隐形挡板 Z（防止物体穿出房间） */
export const ROOM_FRONT_Z = ROOM_WALL_Z + ROOM_FLOOR_DEPTH + 0.06;
