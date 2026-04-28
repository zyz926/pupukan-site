# 3D Quilt Showcase

一个基于 Next.js + React Three Fiber + Prisma 的 3D 互动床盖展示站。

## 平台自动判断与最优选择

当前项目包含：
- 服务端渲染路由（Next App Router）
- API 路由
- Prisma 数据库访问

因此属于有服务端项目，部署优先级为：
1. Vercel（最优，已采用）
2. Railway
3. Render

## 本地开发

```bash
npm ci
npm run dev
```

打开 `http://localhost:3000`。

## 生产部署（Vercel）

### 1) 配置环境变量

复制 `.env.example` 并在 Vercel Project Settings -> Environment Variables 中配置。

核心必填：
- `DATABASE_URL`
- `AUTH_SECRET`
- `NEXTAUTH_URL`
- `S3_ENDPOINT`
- `S3_REGION`
- `S3_BUCKET`
- `S3_ACCESS_KEY`
- `S3_SECRET_KEY`
- `S3_PUBLIC_BASE_URL`

### 2) 本地预检查

```bash
npm run env:check:vercel
```

### 3) 构建与迁移

Vercel 使用 `vercel.json` 中的构建命令：

```bash
npm run build:vercel
```

该命令依次执行：
1. 环境变量校验
2. `prisma migrate deploy`
3. `next build`

### 4) 资源路径与体积检查（推荐）

```bash
npm run build:prod:check
```

会自动执行：
- `npm run build`
- `npm run audit:assets`
- `npm run report:build-size`

## 关键部署文件

- `vercel.json`：Vercel 构建入口
- `.env.example`：环境变量模板
- `.gitignore`：忽略真实密钥并保留模板文件
- `next.config.ts`：压缩、缓存头、图片格式和 CDN 前缀配置

## 生产部署（宝塔）

如果你使用云服务器 + 宝塔，请直接看：

- `docs/baota-deploy.md`

配套文件：

- `ecosystem.config.cjs`：PM2 启动配置
- `scripts/deploy-baota.sh`：服务器一键更新脚本
- `deploy/nginx/pupukan.com.conf`：Nginx 反代模板
