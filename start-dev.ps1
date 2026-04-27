# 从任意位置启动：切换到脚本所在目录（支持中文路径）后执行 npm run dev
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
Write-Host "Working directory: $(Get-Location)"
npm run dev
