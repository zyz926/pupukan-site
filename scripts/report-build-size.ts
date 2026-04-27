import { readdir, stat } from "fs/promises";
import path from "path";

const root = process.cwd();

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(abs)));
    else out.push(abs);
  }
  return out;
}

function format(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
}

async function main() {
  const nextDir = path.join(root, ".next");
  const staticDir = path.join(nextDir, "static");
  const files = await walk(nextDir);
  let total = 0;
  for (const f of files) {
    const s = await stat(f);
    total += s.size;
  }
  const staticFiles = await walk(staticDir).catch(() => []);
  let staticTotal = 0;
  for (const f of staticFiles) {
    const s = await stat(f);
    staticTotal += s.size;
  }
  console.log(`NEXT_TOTAL=${format(total)}`);
  console.log(`NEXT_STATIC_TOTAL=${format(staticTotal)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
