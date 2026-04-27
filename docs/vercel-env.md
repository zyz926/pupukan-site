# Vercel Environment Variables

## Core (required)

- `DATABASE_URL`
- `AUTH_SECRET`
- `NEXTAUTH_URL`
- `S3_ENDPOINT`
- `S3_REGION`
- `S3_BUCKET`
- `S3_ACCESS_KEY`
- `S3_SECRET_KEY`
- `S3_PUBLIC_BASE_URL`

## WeChat login (required when enabled)

- `WECHAT_APP_ID`
- `WECHAT_APP_SECRET`

## WeChat Pay (required when enabled)

- `WECHAT_MCH_ID`
- `WECHAT_API_V3_KEY`
- `WECHAT_MCH_SERIAL_NO`
- `WECHAT_PRIVATE_KEY_PEM`
- `WECHAT_NOTIFY_URL`

## Validation

Before deploying to Vercel, validate env values locally:

```bash
npm run env:check:vercel
```

Vercel build uses:

```bash
npm run build:vercel
```
