# 生产部署说明

本文对应「Docker、Redis、CDN、备份、监控、SSL、CI/CD」的落地方式与操作入口。

## 1. Docker 容器化

- **镜像构建**：根目录 [`Dockerfile`](../Dockerfile) 多阶段构建 Next.js，启动前执行 `prisma migrate deploy`。
- **编排**：[`docker-compose.yml`](../docker-compose.yml) 包含 `postgres`、`redis`、`app`。
- **本地/服务器启动**（需先设置 `AUTH_SECRET` 等，见下）：

```bash
cp .env.example .env
# 编辑 .env，至少设置 AUTH_SECRET、NEXTAUTH_URL
docker compose up -d --build
```

- **数据库**：已切换为 **PostgreSQL**（`prisma/schema.prisma`）。本地开发可 `docker compose up postgres redis -d`，`DATABASE_URL` 指向该实例后执行 `npx prisma migrate dev`。
- **从 SQLite 迁移**：若曾使用 `file:./dev.db`，需自行导出数据或重新 `db:seed`（仅开发数据可丢弃时）。

## 2. Redis 缓存

- 环境变量 **`REDIS_URL`**，例如 `redis://redis:6379`（compose 内）或云 Redis 带密码地址。
- 未设置时：**登录失败次数限制**仍使用进程内 Map；多副本部署时请配置 Redis，否则限流状态不一致。
- 实现：[`src/lib/redis.ts`](../src/lib/redis.ts)、[`src/lib/auth-rate-limit.ts`](../src/lib/auth-rate-limit.ts)。

## 3. CDN（静态资源加速）

- 在 `.env` 中设置 **`ASSET_PREFIX`** 或 **`NEXT_PUBLIC_ASSET_PREFIX`** 为你的 CDN 根 URL（须带协议，无尾斜杠），例如 `https://cdn.example.com`。
- Next.js 会将 `/_next/static` 等资源前缀指向该地址；需保证 CDN 回源或构建产物同步策略正确（常见做法：部署后把 `.next/static` 推到对象存储并由 CDN 提供）。

## 4. 数据库备份与恢复

- Shell 脚本（需本机或容器内安装 `pg_dump` / `psql`）：
  - [`scripts/db-backup.sh`](../scripts/db-backup.sh)
  - [`scripts/db-restore.sh`](../scripts/db-restore.sh)
- 示例：

```bash
export DATABASE_URL="postgresql://user:pass@host:5432/db"
sh scripts/db-backup.sh ./backups/manual.sql.gz
sh scripts/db-restore.sh ./backups/manual.sql.gz
```

- 生产建议：云数据库自动备份 + 定期将逻辑备份存到对象存储。

## 5. 监控与日志

- **结构化日志**：[`src/lib/logger.ts`](../src/lib/logger.ts)（pino）。设置 **`LOG_LEVEL`**（如 `info`、`warn`）控制粒度；生产 JSON 日志可接入 Loki、阿里云 SLS、Datadog 等。
- **错误追踪**：`.env` 中 **`SENTRY_DSN`** 已预留；接入 [Sentry Next.js](https://docs.sentry.io/platforms/javascript/guides/nextjs/) 需在依赖中安装 `@sentry/nextjs` 并按官方向导添加 `instrumentation`（可按需再开任务集成）。

## 6. SSL 证书与安全响应头

- **应用层**：[`next.config.ts`](../next.config.ts) 已配置 `X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`；生产环境启用 **HSTS**（仅在全站 HTTPS 时合理）。
- **边缘 TLS**：推荐使用反向代理或托管平台终止 HTTPS。
- **Caddy 示例**（自动证书）：先编辑 [`docker/caddy/Caddyfile`](../docker/caddy/Caddyfile)，把 `example.com` 换成你的域名，再执行：

```bash
docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d
```

  首次需保证 **80/443 对公网开放** 且域名解析到本机，Let's Encrypt 才能签发。

## 7. CI/CD

- GitHub Actions：见 [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)（安装依赖、lint、typecheck、测试、构建）。
- 部署到自有服务器：可在 workflow 中增加 `docker build` + `docker push`，再通过 SSH 执行 `docker compose pull && up -d`；或使用 Kubernetes、云厂商容器服务，按环境注入密钥（勿将 `.env` 提交仓库）。

## 环境变量速查

| 变量 | 用途 |
|------|------|
| `DATABASE_URL` | PostgreSQL 连接串 |
| `REDIS_URL` | Redis（多实例限流等） |
| `AUTH_SECRET` / `NEXTAUTH_URL` | 会话与 OAuth 根地址 |
| `ASSET_PREFIX` | CDN 静态前缀 |
| `LOG_LEVEL` | pino 日志级别 |
| `SENTRY_DSN` | 错误上报（需额外 SDK 集成） |
