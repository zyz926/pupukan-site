#!/usr/bin/env sh
# PostgreSQL 逻辑备份（docker-compose 内 postgres 服务名默认为 postgres）
# 用法: DATABASE_URL 或参数: ./db-backup.sh [备份文件路径]
set -e
OUT="${1:-./backups/db-$(date +%Y%m%d-%H%M%S).sql.gz}"
mkdir -p "$(dirname "$OUT")"
if [ -n "${DATABASE_URL:-}" ]; then
  pg_dump "$DATABASE_URL" | gzip >"$OUT"
else
  echo "请设置 DATABASE_URL，或在宿主机安装 pg_dump 后执行" >&2
  exit 1
fi
echo "已写入 $OUT"
