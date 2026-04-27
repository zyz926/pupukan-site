#!/usr/bin/env sh
# 从 gzip 压缩的 SQL 恢复 PostgreSQL
# 用法: DATABASE_URL=... ./db-restore.sh ./backups/xxx.sql.gz
set -e
FILE="${1:?指定 .sql.gz 文件}"
if [ ! -f "$FILE" ]; then
  echo "文件不存在: $FILE" >&2
  exit 1
fi
if [ -z "${DATABASE_URL:-}" ]; then
  echo "请设置 DATABASE_URL" >&2
  exit 1
fi
gunzip -c "$FILE" | psql "$DATABASE_URL"
echo "恢复完成"
