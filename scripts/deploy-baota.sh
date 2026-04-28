#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/www/wwwroot/pupukan-site"
APP_NAME="pupukan-site"

echo "[1/6] Enter app directory"
cd "$APP_DIR"

echo "[2/6] Pull latest code"
git fetch --all --prune
git reset --hard origin/main

echo "[3/6] Install dependencies"
npm ci

echo "[4/6] Run database migrations"
npx prisma migrate deploy

echo "[5/6] Build production assets"
npm run build

echo "[6/6] Start/reload PM2 app"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 reload "$APP_NAME"
else
  pm2 start ecosystem.config.cjs --only "$APP_NAME"
fi

pm2 save
echo "Deploy finished."
