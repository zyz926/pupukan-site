import { existsSync } from "fs";
import { readdir, readFile } from "fs/promises";
import path from "path";

const workspace = process.cwd();
const publicDir = path.join(workspace, "public");
const srcDir = path.join(workspace, "src");

const STATIC_PREFIXES = ["/patterns/", "/models/", "/textures/", "/assets/"];
const DYNAMIC_PREFIXES = ["/uploads/"];

async function listSourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await listSourceFiles(abs)));
      continue;
    }
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(e.name)) continue;
    out.push(abs);
  }
  return out;
}

async function collectLiteralPaths() {
  const matches: string[] = [];
  const regex = /["'`]\/(patterns|audio|models|textures|assets|uploads)\/[^"'`]+["'`]/g;
  const files = await listSourceFiles(srcDir);
  for (const abs of files) {
    const content = await readFile(abs, "utf8");
    const hits = content.match(regex) ?? [];
    for (const hit of hits) {
      matches.push(hit.slice(1, -1));
    }
  }
  return [...new Set(matches)];
}

async function main() {
  const literals = await collectLiteralPaths();
  const missing: string[] = [];
  for (const literal of literals) {
    if (DYNAMIC_PREFIXES.some((p) => literal.startsWith(p))) continue;
    if (!STATIC_PREFIXES.some((p) => literal.startsWith(p))) continue;
    const rel = literal.replace(/^\//, "");
    const full = path.join(publicDir, rel);
    if (!existsSync(full)) missing.push(literal);
  }
  if (missing.length > 0) {
    console.error("Missing public assets:");
    for (const m of missing) console.error(`- ${m}`);
    process.exit(1);
  }
  console.log("Asset path audit passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
