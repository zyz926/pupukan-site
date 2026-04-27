import * as THREE from "three";
import {
  BED_BASE_TOP_Y,
  BED_COVER_GROUP_Y_EPS,
  BED_LENGTH,
  BED_WIDTH,
  MATTRESS_HALF_EXTENTS,
  MATTRESS_CENTER_Z,
  MATTRESS_RIGID_POSITION,
  MATTRESS_TOP_Y,
  QUILT_COVER_THICKNESS_M,
  QUILT_MESH_SOLID_THICKNESS_M,
} from "./bed-dimensions";

const T = QUILT_COVER_THICKNESS_M;
const MW = BED_WIDTH - 0.06;
const MD = BED_LENGTH - 0.12;
const MX = MW / 2;
const MZ = MD / 2;
const Z0 = MATTRESS_CENTER_Z;

// 形态控制：
// - 后沿：只到枕头底下（比床垫后沿更靠前），减少靠床头穿模
// - 前沿/两侧：与床垫外沿一致加长，垂边更长、更易自然下垂
const BACK_INSET = 0.16; // 从床垫后沿往前收（米），后端缩短至不触枕头
const OVERHANG = 0.34; // 床垫前沿/两侧往外延伸（米）
const SIDE_OVERHANG_EXTRA = 0.03; // 床盖整体前移后，补齐左右垂边长度

/** 席梦思 +Z 方向顶面/前脸判定收短，与 SIDE_OVERHANG_EXTRA 对齐，使前垂与左右垂边长度一致 */
const MATTRESS_FRONT_Z_TRIM = SIDE_OVERHANG_EXTRA;
const MATTRESS_FRONT_COLLIDE_Z = Z0 + MZ - MATTRESS_FRONT_Z_TRIM;

/** 床盖组世界 Y 与 BedCover restY 一致 */
const BED_COVER_GROUP_Y = MATTRESS_TOP_Y + QUILT_COVER_THICKNESS_M + BED_COVER_GROUP_Y_EPS;
/** 布点底面世界高度不低于此，避免与地板网格穿插 */
const FLOOR_MIN_WORLD_Y = 0.012;

const MATTRESS_HALF_H = MATTRESS_HALF_EXTENTS[1];
const MATTRESS_BOTTOM_WORLD = MATTRESS_RIGID_POSITION[1] - MATTRESS_HALF_H;
/** 略早触发侧向排斥，但不过大，避免布面被“拱”出扭曲折痕 */
const EDGE_KEEP_OUT = 0.022;
/** 单轴推出量；角区用对角分量，比原先前角径向硬推更自然 */
const SIDE_PUSH = 0.02;
const CORNER_DIAG_SCALE = 0.85;
const FRONT_PUSH_EXTRA = 0.013;
const FRONT_FACE_BAND = 0.045;
const MAX_STEP_DELTA = 0.032;
const FRONT_HARD_CLAMP_DEPTH = 0.05;
const CORNER_WEIGHT_GAIN = 0.78;
const SIDE_WALL_BAND_Z = 0.03;
const SIDE_WALL_TOP_OFFSET = 0.004;
// 抬高床盖与席慕斯之间的最小判定间隙，避免近距离观察时穿模。
const TOP_SURFACE_MIN_Y = 0.01;
const FRONT_DAMP_BAND = 0.14;
const FRONT_VELOCITY_DAMP = 0.78;
const BED_BASE_HALF_W = BED_WIDTH / 2 + 0.02;
const BED_BASE_HALF_L = BED_LENGTH / 2 + 0.02;
const BED_BASE_SIDE_PUSH = 0.026;
const BED_BASE_TOP_CLEARANCE = 0.008;
const TOP_SURFACE_FRICTION_BAND = 0.028;
const TOP_SURFACE_FRICTION_DAMP = 0.36;
const TOP_SURFACE_RESTORE_STIFFNESS = 0.022;
const EDGE_SLIP_GUARD_BAND = 0.08;
const EDGE_SLIP_GUARD_DAMP = 0.38;

/** 拖拽核内单帧最大位移（米），防止穿模 */
const GRAB_MAX_DELTA_PER_FRAME = 0.078;
/** 抓取核半径（局部空间，近似欧氏） */
const GRAB_RADIUS_DEFAULT = 0.58;
const GRAB_STIFFNESS = 1;
const GRAB_PREV_BLEND = 0.93;
const GRAB_FRICTION_SKIP = 0.08;
const GRAB_MAX_STEP_MULT = 3.2;
const CLOTH_GRAVITY = new THREE.Vector3(0, -8.8, 0);
const CLOTH_LINEAR_DAMPING = 0.3;
const CLOTH_ANGULAR_DAMPING = 0.4;

/** 结构 / 剪切 / 弯折 弹簧强度倍率：弯折更软 → 易形成布褶，不易“板结”卡死 */
type Spring = { a: number; b: number; rest: number; kMul: number };

/**
 * 薄绗缝床盖：质点网格 + PBD 弹簧 + 与床垫 AABB 碰撞。
 * 局部坐标：y=0 为床盖顶面，y 负向为下垂。
 */
export class QuiltClothSim {
  readonly nx: number;
  readonly nz: number;
  readonly count: number;
  readonly pos: Float32Array;
  readonly rest: Float32Array;
  readonly pin: Uint8Array;
  /** 指针拖拽时为 true，允许局部 y>0 以便把床盖提起；松手后由 resolveMattress 收回 */
  dragLiftActive = false;
  /**
   * 单质点硬跟手：每帧将索引对应 pos/prev 设为局部目标，不参与 Verlet 位移与 PBD 移动、不参与床垫/地面挤出。
   * 松手后 clearHardFollow()。
   */
  private hardFollowIndex: number | null = null;
  private hardFollowX = 0;
  private hardFollowY = 0;
  private hardFollowZ = 0;
  /** 本帧各质点抓取权重 [0,1]，用于 step 内跳过床面摩擦/回中 */
  readonly grabInfluence: Float32Array;
  private readonly prev: Float32Array;
  private readonly springs: Spring[];
  private settleFrames = 0;
  readonly pbdIterations: number;
  readonly maxStepDt: number;

  constructor(
    nx: number,
    nz: number,
    options?: { pbdIterations?: number; maxStepDt?: number },
  ) {
    this.nx = nx;
    this.nz = nz;
    this.count = nx * nz;
    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.rest = new Float32Array(this.count * 3);
    this.pin = new Uint8Array(this.count);
    this.grabInfluence = new Float32Array(this.count);
    this.springs = [];

    const mattressBack = Z0 - MZ;
    const clothBack = mattressBack + BACK_INSET;
    // 前缘世界位置与原先 (Z0+MZ)+OVERHANG 相同：收短判定 + 补上侧向额外外伸
    const clothFront = MATTRESS_FRONT_COLLIDE_Z + OVERHANG + SIDE_OVERHANG_EXTRA;
    const sideOverhang = OVERHANG + SIDE_OVERHANG_EXTRA;
    const clothW = MW + 2 * sideOverhang;
    const clothD = clothFront - clothBack;

    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const i = iz * nx + ix;
        const u = ix / (nx - 1);
        const v = iz / (nz - 1);
        const x = (u - 0.5) * clothW;
        const z = clothBack + v * clothD;
        const y = 0;
        this.pos[i * 3] = x;
        this.pos[i * 3 + 1] = y;
        this.pos[i * 3 + 2] = z;
        this.prev[i * 3] = x;
        this.prev[i * 3 + 1] = y;
        this.prev[i * 3 + 2] = z;
        this.rest[i * 3] = x;
        this.rest[i * 3 + 1] = y;
        this.rest[i * 3 + 2] = z;

        // 关闭固定点：全布面自由模拟，避免任何“钩住”现象。
        this.pin[i] = 0;
      }
    }

    const addSpring = (a: number, b: number, kMul: number) => {
      const ax = this.pos[a * 3];
      const ay = this.pos[a * 3 + 1];
      const az = this.pos[a * 3 + 2];
      const bx = this.pos[b * 3];
      const by = this.pos[b * 3 + 1];
      const bz = this.pos[b * 3 + 2];
      const rest = Math.hypot(ax - bx, ay - by, az - bz);
      this.springs.push({ a, b, rest, kMul });
    };

    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const i = iz * nx + ix;
        if (ix + 1 < nx) addSpring(i, i + 1, 1);
        if (iz + 1 < nz) addSpring(i, i + nx, 1);
        /** 二阶：低倍率 = 弯折更柔，褶皱更自然，减少与床垫硬推挤时的折叠卡死 */
        if (ix + 2 < nx) addSpring(i, i + 2, 0.33);
        if (iz + 2 < nz) addSpring(i, i + 2 * nx, 0.33);
        if (ix + 1 < nx && iz + 1 < nz) {
          addSpring(i, i + 1 + nx, 0.74);
          addSpring(i + 1, i + nx, 0.74);
        }
      }
    }

    for (let iz = 0; iz < nz - 1; iz++) {
      for (let ix = 0; ix < nx - 1; ix++) {
        const i = iz * nx + ix;
        addSpring(i, i + 1 + nx, 0.62);
      }
    }

    this.pbdIterations = Math.max(
      4,
      Math.min(16, options?.pbdIterations ?? 12),
    );
    this.maxStepDt = options?.maxStepDt ?? 1 / 30;
  }

  reset() {
    for (let i = 0; i < this.count; i++) {
      this.pos[i * 3] = this.rest[i * 3];
      this.pos[i * 3 + 1] = this.rest[i * 3 + 1];
      this.pos[i * 3 + 2] = this.rest[i * 3 + 2];
      this.prev[i * 3] = this.rest[i * 3];
      this.prev[i * 3 + 1] = this.rest[i * 3 + 1];
      this.prev[i * 3 + 2] = this.rest[i * 3 + 2];
    }
    // 铺上瞬间给一段“稳定期”，抑制速度继承导致的乱弹
    this.settleFrames = 18;
    this.grabInfluence.fill(0);
    this.hardFollowIndex = null;
  }

  /** 拖拽中每帧调用：抓取质点贴合平面交点（布料局部坐标）。 */
  setHardFollowTarget(index: number, lx: number, ly: number, lz: number) {
    if (index < 0 || index >= this.count) return;
    this.hardFollowIndex = index;
    this.hardFollowX = lx;
    this.hardFollowY = ly;
    this.hardFollowZ = lz;
  }

  clearHardFollow() {
    this.hardFollowIndex = null;
  }

  /**
   * 相机平面上的局部位移增量作用在抓取中心邻域质点；同步 prev 减轻 Verlet 震荡。
   */
  applyGrabFromPlaneDelta(
    centerParticleIndex: number,
    dlx: number,
    dly: number,
    dlz: number,
    radius = GRAB_RADIUS_DEFAULT,
    stiffness = GRAB_STIFFNESS,
  ) {
    if (centerParticleIndex < 0 || centerParticleIndex >= this.count) return;
    if (
      Math.abs(dlx) < 1e-9 &&
      Math.abs(dly) < 1e-9 &&
      Math.abs(dlz) < 1e-9
    ) {
      return;
    }
    const ci = centerParticleIndex * 3;
    const cx = this.pos[ci];
    const cy = this.pos[ci + 1];
    const cz = this.pos[ci + 2];
    const r2 = radius * radius;

    for (let i = 0; i < this.count; i++) {
      if (this.pin[i]) continue;
      const ix = i * 3;
      const px = this.pos[ix] - cx;
      const py = this.pos[ix + 1] - cy;
      const pz = this.pos[ix + 2] - cz;
      const d2 = px * px + py * py + pz * pz;
      if (d2 > r2) continue;
      /** 略凸的权重：中心拉得动、外圈也跟手，整体更易拖 */
      const w0 = 1 - d2 / r2;
      const w = w0 * w0;
      let mx = dlx * stiffness * w;
      let my = dly * stiffness * w;
      let mz = dlz * stiffness * w;
      const mlen = Math.hypot(mx, my, mz);
      const cap = GRAB_MAX_DELTA_PER_FRAME * w;
      if (mlen > cap && mlen > 1e-9) {
        const s = cap / mlen;
        mx *= s;
        my *= s;
        mz *= s;
      }
      this.pos[ix] += mx;
      this.pos[ix + 1] += my;
      this.pos[ix + 2] += mz;
      this.prev[ix] += mx * GRAB_PREV_BLEND;
      this.prev[ix + 1] += my * GRAB_PREV_BLEND;
      this.prev[ix + 2] += mz * GRAB_PREV_BLEND;
      if (w > this.grabInfluence[i]) this.grabInfluence[i] = w;
    }
    this.settleFrames = 0;
  }

  step(dt: number) {
    const g = CLOTH_GRAVITY.y;
    const linearDrag = 1 - CLOTH_LINEAR_DAMPING;
    const angularDrag = 1 - CLOTH_ANGULAR_DAMPING;
    const damp = this.settleFrames > 0 ? linearDrag * 0.9 : linearDrag;
    const h = Math.min(dt, this.maxStepDt);
    const dt2 = h * h;
    const grav = g * dt2 * 0.98;
    const hf = this.hardFollowIndex;

    for (let i = 0; i < this.count; i++) {
      if (this.pin[i]) continue;
      if (hf !== null && i === hf) {
        const ix = i * 3;
        this.pos[ix] = this.hardFollowX;
        this.pos[ix + 1] = this.hardFollowY;
        this.pos[ix + 2] = this.hardFollowZ;
        this.prev[ix] = this.hardFollowX;
        this.prev[ix + 1] = this.hardFollowY;
        this.prev[ix + 2] = this.hardFollowZ;
        this.grabInfluence[i] = 1;
        continue;
      }
      const x = this.pos[i * 3];
      const y = this.pos[i * 3 + 1];
      const z = this.pos[i * 3 + 2];
      const px = this.prev[i * 3];
      const py = this.prev[i * 3 + 1];
      const pz = this.prev[i * 3 + 2];
      let vx = (x - px) * damp * angularDrag;
      let vy = (y - py) * damp + grav;
      let vz = (z - pz) * damp * angularDrag;
      const gInf = this.grabInfluence[i];
      const grabSkipFriction = this.dragLiftActive && gInf > GRAB_FRICTION_SKIP;
      // 顶面摩擦：贴床区域大幅衰减横向速度，防止床盖持续滑下床沿。
      if (
        !grabSkipFriction &&
        Math.abs(x) <= MX - 0.03 &&
        z >= Z0 - MZ + 0.03 &&
        z <= MATTRESS_FRONT_COLLIDE_Z - 0.03 &&
        y >= TOP_SURFACE_MIN_Y - TOP_SURFACE_FRICTION_BAND &&
        y <= TOP_SURFACE_MIN_Y + TOP_SURFACE_FRICTION_BAND
      ) {
        vx *= TOP_SURFACE_FRICTION_DAMP;
        vz *= TOP_SURFACE_FRICTION_DAMP;
        // 床面“防下滑回中”：轻微拉回到初始 z，避免整体慢慢向前溜。
        const restZ = this.rest[i * 3 + 2];
        vz += (restZ - z) * TOP_SURFACE_RESTORE_STIFFNESS;
      }
      // 床垫边缘止滑：进入边缘带时进一步削弱横向速度，防止翻边后继续外滑。
      const nearSideEdge = Math.abs(Math.abs(x) - MX) <= EDGE_SLIP_GUARD_BAND;
      const nearBackEdge = z <= Z0 - MZ + EDGE_SLIP_GUARD_BAND;
      const nearFrontEdge = z >= MATTRESS_FRONT_COLLIDE_Z - EDGE_SLIP_GUARD_BAND;
      if (!grabSkipFriction && (nearSideEdge || nearBackEdge || nearFrontEdge)) {
        vx *= EDGE_SLIP_GUARD_DAMP;
        vz *= EDGE_SLIP_GUARD_DAMP;
      }
      // 前沿额外阻尼：抑制前端夹持区的来回抽搐
      if (
        !grabSkipFriction &&
        Math.abs(x) <= MX + 0.06 &&
        z >= MATTRESS_FRONT_COLLIDE_Z - FRONT_DAMP_BAND &&
        z <= MATTRESS_FRONT_COLLIDE_Z + OVERHANG + SIDE_OVERHANG_EXTRA + 0.04
      ) {
        vz *= FRONT_VELOCITY_DAMP;
      }
      // 四角区域附加重量：越靠近四角，向下加速度越大
      const cornerX = Math.max(0, (Math.abs(x) - MX * 0.72) / (MX * 0.28));
      const cornerZBack = Math.max(0, ((Z0 - MZ + 0.24) - z) / 0.24);
      const cornerZFront = Math.max(0, (z - (MATTRESS_FRONT_COLLIDE_Z - 0.24)) / 0.24);
      const cornerZ = Math.max(cornerZBack, cornerZFront);
      const cornerWeight = Math.min(1, cornerX * cornerZ);
      vy += grav * CORNER_WEIGHT_GAIN * cornerWeight;
      // 限制单帧位移，防止大 dt 或局部约束叠加引发抽动
      const vLen = Math.hypot(vx, vy, vz);
      const maxStep =
        grabSkipFriction ? MAX_STEP_DELTA * GRAB_MAX_STEP_MULT : MAX_STEP_DELTA;
      if (vLen > maxStep) {
        const s = maxStep / vLen;
        vx *= s;
        vy *= s;
        vz *= s;
      }
      this.prev[i * 3] = x;
      this.prev[i * 3 + 1] = y;
      this.prev[i * 3 + 2] = z;
      this.pos[i * 3] = x + vx;
      this.pos[i * 3 + 1] = y + vy;
      this.pos[i * 3 + 2] = z + vz;
    }

    const iters = this.pbdIterations;
    const kBase = 0.51;
    for (let it = 0; it < iters; it++) {
      for (const s of this.springs) {
        const ia = s.a * 3;
        const ib = s.b * 3;
        let ax = this.pos[ia];
        let ay = this.pos[ia + 1];
        let az = this.pos[ia + 2];
        let bx = this.pos[ib];
        let by = this.pos[ib + 1];
        let bz = this.pos[ib + 2];
        const dx = bx - ax;
        const dy = by - ay;
        const dz = bz - az;
        const len = Math.hypot(dx, dy, dz) || 1e-8;
        const err = (len - s.rest) / len;
        const k = kBase * s.kMul;
        const cx = dx * err * 0.5 * k;
        const cy = dy * err * 0.5 * k;
        const cz = dz * err * 0.5 * k;
        const lockA = this.pin[s.a] || (hf !== null && s.a === hf);
        const lockB = this.pin[s.b] || (hf !== null && s.b === hf);
        if (!lockA) {
          ax += cx;
          ay += cy;
          az += cz;
          this.pos[ia] = ax;
          this.pos[ia + 1] = ay;
          this.pos[ia + 2] = az;
        }
        if (!lockB) {
          bx -= cx;
          by -= cy;
          bz -= cz;
          this.pos[ib] = bx;
          this.pos[ib + 1] = by;
          this.pos[ib + 2] = bz;
        }
      }

      for (let i = 0; i < this.count; i++) {
        if (this.pin[i]) {
          this.pos[i * 3] = this.rest[i * 3];
          this.pos[i * 3 + 1] = this.rest[i * 3 + 1];
          this.pos[i * 3 + 2] = this.rest[i * 3 + 2];
        } else if (hf !== null && i === hf) {
          const ix = i * 3;
          this.pos[ix] = this.hardFollowX;
          this.pos[ix + 1] = this.hardFollowY;
          this.pos[ix + 2] = this.hardFollowZ;
          this.prev[ix] = this.hardFollowX;
          this.prev[ix + 1] = this.hardFollowY;
          this.prev[ix + 2] = this.hardFollowZ;
        } else {
          this.resolveMattress(i);
          this.resolveGround(i);
        }
      }
    }
    if (this.settleFrames > 0) this.settleFrames--;
    this.grabInfluence.fill(0);
  }

  /** 世界坐标：顶面 y = MATTRESS_TOP_Y + T + localY */
  private resolveMattress(i: number) {
    const lx = this.pos[i * 3];
    let ly = this.pos[i * 3 + 1];
    const lz = this.pos[i * 3 + 2];
    const wx = lx;
    const wy = MATTRESS_TOP_Y + T + ly;
    const wz = lz;
    /** 提起/拖拽时减弱硬挤出，避免前沿与侧墙约束互斥导致折叠卡死 */
    const liftSoft = this.dragLiftActive ? 0.58 : 1;

    // 防止弹簧把床盖“拱”到床面以上造成漂浮感（拖拽时关闭以允许提起）
    if (!this.dragLiftActive && ly > 0) {
      ly = 0;
      this.pos[i * 3 + 1] = ly;
    }

    if (
      Math.abs(wx) <= MX - 0.02 &&
      wz >= Z0 - MZ + 0.02 &&
      wz <= MATTRESS_FRONT_COLLIDE_Z - 0.02
    ) {
      if (ly < TOP_SURFACE_MIN_Y) ly = TOP_SURFACE_MIN_Y;
      this.pos[i * 3 + 1] = ly;
      return;
    }

    // 在床垫上表面边缘带增加防穿透夹持，避免前沿下陷后与床垫穿模
    if (
      Math.abs(wx) <= MX + EDGE_KEEP_OUT &&
      wz >= Z0 - MZ - EDGE_KEEP_OUT &&
      wz <= MATTRESS_FRONT_COLLIDE_Z + EDGE_KEEP_OUT &&
      wy >= MATTRESS_TOP_Y - 0.035 &&
      wy <= MATTRESS_TOP_Y + 0.015
    ) {
      const minY = TOP_SURFACE_MIN_Y;
      if (ly < minY) {
        ly = minY;
        this.pos[i * 3 + 1] = ly;
        this.prev[i * 3 + 1] = ly;
      }
    }

    // 前沿中段单独防穿透：进入前脸带时直接推出前脸外
    if (
      Math.abs(wx) <= MX + EDGE_KEEP_OUT &&
      wz >= MATTRESS_FRONT_COLLIDE_Z - FRONT_FACE_BAND &&
      wz <= MATTRESS_FRONT_COLLIDE_Z + FRONT_FACE_BAND &&
      wy >= MATTRESS_BOTTOM_WORLD - 0.02 &&
      wy <= MATTRESS_TOP_Y + 0.015
    ) {
      const pushZ =
        MATTRESS_FRONT_COLLIDE_Z +
        (SIDE_PUSH + FRONT_PUSH_EXTRA) * liftSoft;
      this.pos[i * 3 + 2] = Math.max(this.pos[i * 3 + 2], pushZ);
      this.prev[i * 3 + 2] = this.pos[i * 3 + 2];
      const minY = TOP_SURFACE_MIN_Y;
      if (this.pos[i * 3 + 1] < minY) {
        this.pos[i * 3 + 1] = minY;
        this.prev[i * 3 + 1] = minY;
      }
    }

    // 前沿硬夹持：拖拽时跳过，避免与侧向褶皱求解冲突
    if (
      !this.dragLiftActive &&
      Math.abs(wx) <= MX + EDGE_KEEP_OUT &&
      wy >= MATTRESS_TOP_Y - FRONT_HARD_CLAMP_DEPTH &&
      wy <= MATTRESS_TOP_Y + 0.015
    ) {
      const minFrontZ = MATTRESS_FRONT_COLLIDE_Z + SIDE_PUSH + FRONT_PUSH_EXTRA;
      if (
        this.pos[i * 3 + 2] > MATTRESS_FRONT_COLLIDE_Z - FRONT_FACE_BAND &&
        this.pos[i * 3 + 2] < minFrontZ
      ) {
        this.pos[i * 3 + 2] = minFrontZ;
        this.prev[i * 3 + 2] = minFrontZ;
      }
    }

    // 侧墙硬防穿透（重点修复左侧）：进入床垫侧墙体积后直接投影到墙外
    if (
      wz >= Z0 - MZ - SIDE_WALL_BAND_Z &&
      wz <= MATTRESS_FRONT_COLLIDE_Z + SIDE_WALL_BAND_Z &&
      wy >= MATTRESS_BOTTOM_WORLD - 0.02 &&
      wy <= MATTRESS_TOP_Y - SIDE_WALL_TOP_OFFSET
    ) {
      const sp = SIDE_PUSH * liftSoft;
      const leftWall = -MX - sp;
      const rightWall = MX + sp;
      if (wx > -MX - EDGE_KEEP_OUT && wx < 0) {
        this.pos[i * 3] = Math.min(this.pos[i * 3], leftWall);
        this.prev[i * 3] = this.pos[i * 3];
      } else if (wx < MX + EDGE_KEEP_OUT && wx >= 0) {
        this.pos[i * 3] = Math.max(this.pos[i * 3], rightWall);
        this.prev[i * 3] = this.pos[i * 3];
      }
    }

    if (
      Math.abs(wx) <= MX + EDGE_KEEP_OUT &&
      wz >= Z0 - MZ - EDGE_KEEP_OUT &&
      wz <= MATTRESS_FRONT_COLLIDE_Z + EDGE_KEEP_OUT &&
      wy >= MATTRESS_BOTTOM_WORLD - 0.02 &&
      wy <= MATTRESS_TOP_Y + 0.015
    ) {
      const sp = SIDE_PUSH * liftSoft;
      const ox = Math.abs(wx) > MX - EDGE_KEEP_OUT;
      const oz =
        wz < Z0 - MZ + EDGE_KEEP_OUT || wz > MATTRESS_FRONT_COLLIDE_Z - EDGE_KEEP_OUT;
      const invSqrt2 = 0.70710678;
      const d = sp * CORNER_DIAG_SCALE * invSqrt2;
      if (ox && !oz) {
        this.pos[i * 3] = wx > 0 ? MX + sp : -MX - sp;
      } else if (oz && !ox) {
        const frontPush = sp + (wz > Z0 ? FRONT_PUSH_EXTRA * liftSoft : 0);
        this.pos[i * 3 + 2] = wz > Z0
          ? MATTRESS_FRONT_COLLIDE_Z + frontPush
          : Z0 - MZ - sp;
      } else if (ox && oz) {
        // 四角：沿外法线对角推出，避免只动一轴造成的局部折叠/扭曲
        const sx = wx > 0 ? 1 : -1;
        const sz = wz > Z0 ? 1 : -1;
        const frontDiag = sz > 0 ? FRONT_PUSH_EXTRA * 0.65 * liftSoft : 0;
        this.pos[i * 3] = wx + sx * d;
        this.pos[i * 3 + 2] = wz + sz * (d + frontDiag);
      }
    }

    // 床架防穿透：防止床盖质点钻入床底/床沿（非床垫区域）。
    if (
      wy >= -0.01 &&
      wy <= BED_BASE_TOP_Y + 0.02 &&
      Math.abs(wx) <= BED_BASE_HALF_W &&
      Math.abs(wz) <= BED_BASE_HALF_L
    ) {
      const dx = BED_BASE_HALF_W - Math.abs(wx);
      const dz = BED_BASE_HALF_L - Math.abs(wz);
      if (dx < dz) {
        this.pos[i * 3] = wx >= 0
          ? BED_BASE_HALF_W + BED_BASE_SIDE_PUSH
          : -BED_BASE_HALF_W - BED_BASE_SIDE_PUSH;
        this.prev[i * 3] = this.pos[i * 3];
      } else {
        this.pos[i * 3 + 2] = wz >= 0
          ? BED_BASE_HALF_L + BED_BASE_SIDE_PUSH
          : -BED_BASE_HALF_L - BED_BASE_SIDE_PUSH;
        this.prev[i * 3 + 2] = this.pos[i * 3 + 2];
      }
    }

    // 床架上沿可见区防穿透：放大观察时，裙边不应“切”进床体上表面。
    if (
      wy >= BED_BASE_TOP_Y - 0.025 &&
      wy <= BED_BASE_TOP_Y + 0.03 &&
      Math.abs(wx) <= BED_BASE_HALF_W &&
      Math.abs(wz) <= BED_BASE_HALF_L
    ) {
      const insideMattressTop =
        Math.abs(wx) <= MX + 0.01 &&
        wz >= Z0 - MZ - 0.01 &&
        wz <= MATTRESS_FRONT_COLLIDE_Z + 0.01;
      if (!insideMattressTop) {
        const minLy = BED_BASE_TOP_Y + BED_BASE_TOP_CLEARANCE - MATTRESS_TOP_Y - T;
        if (ly < minLy) {
          ly = minLy;
          this.pos[i * 3 + 1] = ly;
          this.prev[i * 3 + 1] = ly;
        }
      }
    }
  }

  /** 地面：挤出网格底面不低于地板，与视觉地面 y≈0 对齐 */
  private resolveGround(i: number) {
    let ly = this.pos[i * 3 + 1];
    const worldBottom = BED_COVER_GROUP_Y + ly - QUILT_MESH_SOLID_THICKNESS_M;
    if (worldBottom < FLOOR_MIN_WORLD_Y) {
      ly = FLOOR_MIN_WORLD_Y - BED_COVER_GROUP_Y + QUILT_MESH_SOLID_THICKNESS_M;
      this.pos[i * 3 + 1] = ly;
      this.prev[i * 3 + 1] = ly;
    }
  }

  copyPositionsToAttribute(target: THREE.BufferAttribute) {
    const arr = target.array as Float32Array;
    for (let i = 0; i < this.count; i++) {
      arr[i * 3] = this.pos[i * 3];
      arr[i * 3 + 1] = this.pos[i * 3 + 1];
      arr[i * 3 + 2] = this.pos[i * 3 + 2];
    }
    target.needsUpdate = true;
  }

  /**
   * 布料局部坐标（与 mesh 几何一致）下对命中点附近质点注入速度脉冲。
   */
  impulseAtLocalPoint(
    lx: number,
    ly: number,
    lz: number,
    lvx: number,
    lvy: number,
    lvz: number,
    radius = 0.24,
  ) {
    const r2 = radius * radius;
    for (let i = 0; i < this.count; i++) {
      if (this.pin[i]) continue;
      const ix = i * 3;
      const x = this.pos[ix];
      const y = this.pos[ix + 1];
      const z = this.pos[ix + 2];
      const dx = x - lx;
      const dy = y - ly;
      const dz = z - lz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r2) continue;
      const w = 1 - d2 / r2;
      this.prev[ix] = this.pos[ix] - lvx * w;
      this.prev[ix + 1] = this.pos[ix + 1] - lvy * w;
      this.prev[ix + 2] = this.pos[ix + 2] - lvz * w;
    }
    this.settleFrames = 0;
  }
}
