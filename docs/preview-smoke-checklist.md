# Preview Smoke Checklist

## Required before smoke

- Vercel env is complete (`npm run env:check:vercel` must pass)
- Preview deployment is green

## Functional checks

- `GET /` returns 200 and renders product scene
- Pattern switching works (including "无床盖")
- `GET /admin/login` returns 200
- Admin upload flow can create pattern and preview images
- API pageview endpoint responds 200: `POST /api/analytics/pageview`

## Data/persistence checks

- Uploaded assets are under `S3_PUBLIC_BASE_URL`
- `PatternRenderMeta` writes and reads from database
- No runtime writes to `public/uploads` or `data/*.json` in production logs

## Pass criteria

- No blocking errors in console/server logs
- 3D scene remains interactive after multiple pattern switches
