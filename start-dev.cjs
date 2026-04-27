/**
 * 从任意当前目录启动：子进程 cwd 固定为项目根（本文件所在目录），避免在用户目录找 package.json。
 * PowerShell（推荐，中文路径更稳）：
 *   powershell -ExecutionPolicy Bypass -File "...\start-dev.ps1"
 * Node：
 *   node "...\start-dev.cjs"
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const { spawn } = require("child_process");

const root = __dirname;

const child = spawn("npm", ["run", "dev"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: { ...process.env },
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
