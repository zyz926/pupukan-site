# Vercel Release Runbook

## 1) Preflight

```bash
npm ci
npm run typecheck
npm run env:check:vercel
```

If env check fails, fill missing values in Vercel Project Settings first.

Security preflight before production:

- Set a strong `AUTH_SECRET` (do not reuse local development secret).
- Set `ADMIN_PATH` and `NEXT_PUBLIC_ADMIN_PATH` to a non-default path (avoid `/admin`).
- Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to non-default credentials.
- Ensure no default/local credentials remain in production env.

## 2) Preview deployment

1. Push branch to remote.
2. Open Vercel Preview URL.
3. Execute smoke checklist:
   - `/` renders and 3D scene is interactive
   - `/admin/login` loads
   - Pattern upload and replacement succeed
   - Pattern switch does not break texture loading

## 3) Production deployment

- Merge to production branch (or promote from Preview).
- Vercel runs:
  - `npm run build:vercel`
  - `prisma migrate deploy`
  - `next build`
- Initialize or rotate admin account credentials as needed:
  - `npm run db:seed`

## 4) Rollback

1. In Vercel dashboard, select the previous healthy deployment.
2. Promote previous deployment to Production.
3. Keep current env set unchanged unless incident is env related.

## 5) First 24h monitoring

- 5xx rate and function failures
- Login success rate
- Admin login failures (watch for brute-force patterns)
- Upload success rate
- Median response time of `/api/*`
- Mobile interaction smoothness on homepage
