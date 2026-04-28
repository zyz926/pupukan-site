# 宝塔部署指南（pupukan.com）

本项目为 Next.js + Prisma 服务端应用，推荐在宝塔中使用 Nginx + PM2 部署。

## 0. 前置条件

- 一台可公网访问的 Linux 云服务器
- 宝塔面板已安装
- 已安装 Node.js（建议 20+）
- 已安装 PM2（`npm i -g pm2`）
- PostgreSQL 已可连接
- 已有对象存储（S3/R2/OSS 兼容）

## 1. 拉取代码

```bash
cd /www/wwwroot
git clone https://github.com/zyz926/pupukan-site.git
cd pupukan-site
```

## 2. 配置环境变量

复制 `.env.example` 为 `.env` 并填写最小必填项：

- `DATABASE_URL`
- `AUTH_SECRET`
- `NEXTAUTH_URL=https://pupukan.com`
- `S3_ENDPOINT`
- `S3_REGION`
- `S3_BUCKET`
- `S3_ACCESS_KEY`
- `S3_SECRET_KEY`
- `S3_PUBLIC_BASE_URL`

## 3. 首次部署

```bash
npm ci
npx prisma migrate deploy
npm run build
pm2 start ecosystem.config.cjs --only pupukan-site
pm2 save
pm2 startup
```

## 4. 宝塔 Nginx 反向代理

1. 在宝塔创建站点：`pupukan.com`
2. 站点设置 -> 反向代理 -> 添加：
   - 目标 URL：`http://127.0.0.1:3000`
3. 也可直接参考配置模板：`deploy/nginx/pupukan.com.conf`

## 5. SSL 证书

在宝塔站点设置中申请 Let's Encrypt 证书，并开启强制 HTTPS。

## 6. 后续更新（推荐）

```bash
bash scripts/deploy-baota.sh
```

该脚本会自动执行：
- 拉取 `origin/main`
- `npm ci`
- `prisma migrate deploy`
- `npm run build`
- PM2 reload
