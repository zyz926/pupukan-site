import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { postprocessShopBgmMp3 } from "./bgm-postprocess";

const srcArg = process.argv[2];
if (!srcArg) {
  console.error("用法: npm run import-bgm -- <用抖音下载器保存的音频文件>");
  console.error("示例: npm run import-bgm -- C:\\Users\\你\\Music\\某首.mp3");
  process.exit(1);
}

const abs = path.resolve(srcArg);
if (!fs.existsSync(abs)) {
  console.error("找不到文件:", abs);
  process.exit(1);
}

const ext = path.extname(abs).toLowerCase();
if (ext === ".exe") {
  console.error(
    "这是抖音下载器程序本身，不是音乐文件，无法从中导出音频。请打开该软件，把作品下载为 mp3/m4a 等，再把下载得到的文件拖进本命令。",
  );
  process.exit(1);
}

const destByExt: Record<string, string> = {
  ".mp3": "shop-bgm.mp3",
  ".m4a": "shop-bgm.m4a",
  ".wav": "shop-bgm.wav",
  ".aac": "shop-bgm.aac",
  ".ogg": "shop-bgm.ogg",
};

const videoLike = new Set([".mp4", ".webm", ".mkv", ".mov", ".avi"]);

const root = process.cwd();
const dir = path.join(root, "public", "audio");
fs.mkdirSync(dir, { recursive: true });

for (const name of fs.readdirSync(dir)) {
  if (name.startsWith("shop-bgm.")) {
    fs.unlinkSync(path.join(dir, name));
  }
}

if (videoLike.has(ext)) {
  if (!ffmpegPath) {
    console.error("未找到 ffmpeg 可执行文件（ffmpeg-static 未就绪）。");
    process.exit(1);
  }
  const dest = path.join(dir, "shop-bgm.mp3");
  const r = spawnSync(
    ffmpegPath,
    ["-y", "-i", abs, "-vn", "-ar", "44100", "-ac", "2", "-codec:a", "libmp3lame", "-q:a", "3", dest],
    { encoding: "utf-8" },
  );
  if (r.status !== 0) {
    console.error("ffmpeg 提取音频失败:", r.stderr || r.error?.message || r.status);
    process.exit(1);
  }
  try {
    postprocessShopBgmMp3(dest);
  } catch (e) {
    console.error("已导出 mp3，但去掉末尾/降音量失败:", e instanceof Error ? e.message : e);
    process.exit(1);
  }
  console.log(
    `已从视频提取并处理到 ${path.relative(root, dest)}（去掉末尾约 5 秒、降低响度），刷新网页后喇叭会播放。`,
  );
  process.exit(0);
}

const destName = destByExt[ext];
if (!destName) {
  console.error(
    `不支持的扩展名: ${ext}。请使用: ${[...Object.keys(destByExt), ...videoLike].join(", ")}`,
  );
  process.exit(1);
}

const dest = path.join(dir, destName);
fs.copyFileSync(abs, dest);
console.log(`已写入 ${path.relative(root, dest)}，运行网站后喇叭会优先播放该文件。`);
