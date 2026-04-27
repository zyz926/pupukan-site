import * as THREE from "three";

/** 程序化中灰布艺：细微杂色 + 凹凸，模拟亚麻/混纺织纹 */
export function createHeadboardFabricBumpTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const t = new THREE.CanvasTexture(canvas);
    return t;
  }

  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 90210;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed & 255) / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const weave =
        Math.sin(x * 0.35 + y * 0.08) * 0.04 +
        Math.sin(y * 0.42 + x * 0.05) * 0.035;
      const grain = (rnd() - 0.5) * 0.06;
      const v = Math.max(0, Math.min(1, 0.5 + weave + grain));
      const byte = Math.floor(v * 255);
      data[i] = byte;
      data[i + 1] = byte;
      data[i + 2] = byte;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(70,70,75,0.12)";
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + Math.sin(y * 0.08) * 0.8);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}
