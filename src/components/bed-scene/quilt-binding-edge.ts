import * as THREE from "three";
import { MATTRESS_CENTER_Z } from "./bed-dimensions";

/** 沿网格周长（逆时针俯视）的顶点索引顺序 */
export function buildPerimeterIndices(nx: number, nz: number): number[] {
  const idx: number[] = [];
  for (let ix = 0; ix < nx; ix++) idx.push(0 * nx + ix);
  for (let iz = 1; iz < nz; iz++) idx.push(iz * nx + (nx - 1));
  for (let ix = nx - 2; ix >= 0; ix--) idx.push((nz - 1) * nx + ix);
  for (let iz = nz - 2; iz >= 1; iz--) idx.push(iz * nx + 0);
  return idx;
}

function outwardXZ(x: number, z: number, centerZ: number) {
  const dx = x;
  const dz = z - centerZ;
  const len = Math.hypot(dx, dz) || 1;
  return { x: dx / len, z: dz / len };
}

export type BindingParams = {
  bindWidth: number;
  bindThickness: number;
  yLift: number;
  centerZ: number;
};

const DEFAULT_PARAMS: BindingParams = {
  bindWidth: 0.045,
  bindThickness: 0.022,
  yLift: 0.0025,
  centerZ: MATTRESS_CENTER_Z,
};

/**
 * 非索引三角列表：每段 2 个四边形（顶面条带 + 外侧垂面）= 4 三角形 = 12 顶点
 */
export function createBindingEdgeGeometry(
  segmentCount: number,
  params: Partial<BindingParams> = {},
): THREE.BufferGeometry {
  const p = { ...DEFAULT_PARAMS, ...params };
  const vertCount = segmentCount * 12;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  (geo as THREE.BufferGeometry & { userData: { params: BindingParams; segCount: number } }).userData = {
    params: p,
    segCount: segmentCount,
  };
  return geo;
}

export function updateBindingEdgeGeometry(
  geo: THREE.BufferGeometry,
  clothPositions: Float32Array,
  perimeter: number[],
  params?: Partial<BindingParams>,
) {
  const ud = (
    geo as THREE.BufferGeometry & {
      userData: { params: BindingParams; segCount: number };
    }
  ).userData;
  const p = { ...ud.params, ...params };
  const segCount = ud.segCount;
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
  const posBuf = posAttr.array as Float32Array;
  const uvOut = uvAttr.array as Float32Array;

  const { bindWidth, bindThickness, yLift, centerZ } = p;
  const n = perimeter.length;
  if (n !== segCount) return;

  let o = 0;
  let uvo = 0;
  for (let s = 0; s < n; s++) {
    const a = perimeter[s];
    const b = perimeter[(s + 1) % n];
    const ax = clothPositions[a * 3];
    const ay = clothPositions[a * 3 + 1];
    const az = clothPositions[a * 3 + 2];
    const bx = clothPositions[b * 3];
    const by = clothPositions[b * 3 + 1];
    const bz = clothPositions[b * 3 + 2];

    const oa = outwardXZ(ax, az, centerZ);
    const ob = outwardXZ(bx, bz, centerZ);
    let ox = (oa.x + ob.x) * 0.5;
    let oz = (oa.z + ob.z) * 0.5;
    const olen = Math.hypot(ox, oz) || 1;
    ox /= olen;
    oz /= olen;

    const aox = ax + ox * bindWidth;
    const aoz = az + oz * bindWidth;
    const box = bx + ox * bindWidth;
    const boz = bz + oz * bindWidth;
    const ayT = ay + yLift;
    const byT = by + yLift;

    const aoxb = aox;
    const aozb = aoz;
    const boxb = box;
    const bozb = boz;
    const ayB = ayT - bindThickness;
    const byB = byT - bindThickness;

    const pushTri = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      u0: number,
      v0: number,
      u1: number,
      v1: number,
      u2: number,
      v2: number,
    ) => {
      posBuf[o] = x0;
      posBuf[o + 1] = y0;
      posBuf[o + 2] = z0;
      posBuf[o + 3] = x1;
      posBuf[o + 4] = y1;
      posBuf[o + 5] = z1;
      posBuf[o + 6] = x2;
      posBuf[o + 7] = y2;
      posBuf[o + 8] = z2;
      uvOut[uvo] = u0;
      uvOut[uvo + 1] = v0;
      uvOut[uvo + 2] = u1;
      uvOut[uvo + 3] = v1;
      uvOut[uvo + 4] = u2;
      uvOut[uvo + 5] = v2;
      o += 9;
      uvo += 6;
    };

    const uA = (ax + 5) * 0.15;
    const vA = (az + 5) * 0.15;
    const uB = (bx + 5) * 0.15;
    const vB = (bz + 5) * 0.15;
    const uAo = (aox + 5) * 0.15;
    const vAo = (aoz + 5) * 0.15;
    const uBo = (box + 5) * 0.15;
    const vBo = (boz + 5) * 0.15;

    pushTri(ax, ayT, az, bx, byT, bz, box, byT, boz, uA, vA, uB, vB, uBo, vBo);
    pushTri(ax, ayT, az, box, byT, boz, aox, ayT, aoz, uA, vA, uBo, vBo, uAo, vAo);

    const vBot = 0.04;
    pushTri(aox, ayT, aoz, box, byT, boz, boxb, byB, bozb, uAo, vAo, uBo, vBo, uBo, vBo - vBot);
    pushTri(aox, ayT, aoz, boxb, byB, bozb, aoxb, ayB, aozb, uAo, vAo, uBo, vBo - vBot, uAo, vAo - vBot);
  }

  posAttr.needsUpdate = true;
  uvAttr.needsUpdate = true;
  geo.computeVertexNormals();
}
