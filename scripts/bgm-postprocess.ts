import { spawnSync } from "node:child_process";
import fs from "node:fs";
import ffmpegPath from "ffmpeg-static";

export type BgmPostprocessOptions = {
  /** 从末尾裁掉的秒数 */
  trimEndSeconds?: number;
  /** 线性音量系数，1 为不变 */
  volumeLinear?: number;
};

function probeDurationSeconds(file: string): number {
  if (!ffmpegPath) throw new Error("ffmpeg-static 未就绪");
  const probe = spawnSync(ffmpegPath, ["-i", file], { encoding: "utf-8" });
  const m = probe.stderr.match(/Duration: (\d{2}):(\d{2}):([\d.,]+)/);
  if (!m) throw new Error("无法从文件中解析时长，请确认是有效音频");
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const sec = parseFloat(m[3].replace(",", "."));
  return h * 3600 + min * 60 + sec;
}

/**
 * 剪掉末尾若干秒并重新编码（同时可做整体响度衰减）。
 */
export function postprocessShopBgmMp3(
  mp3Path: string,
  opts: BgmPostprocessOptions = {},
): void {
  const trimEnd = opts.trimEndSeconds ?? 5;
  const vol = opts.volumeLinear ?? 0.65;
  if (!ffmpegPath) throw new Error("ffmpeg-static 未就绪");
  if (!fs.existsSync(mp3Path)) throw new Error(`文件不存在: ${mp3Path}`);

  const total = probeDurationSeconds(mp3Path);
  const keep = Math.max(0.25, total - trimEnd);
  const tmp = `${mp3Path}.tmp-${Date.now()}.mp3`;
  const r = spawnSync(
    ffmpegPath,
    [
      "-y",
      "-i",
      mp3Path,
      "-t",
      String(keep),
      "-af",
      `volume=${vol}`,
      "-codec:a",
      "libmp3lame",
      "-q:a",
      "3",
      tmp,
    ],
    { encoding: "utf-8" },
  );
  if (r.status !== 0) {
    try {
      fs.unlinkSync(tmp);
    } catch {}
    throw new Error(r.stderr || "ffmpeg 处理失败");
  }
  fs.renameSync(tmp, mp3Path);
}
