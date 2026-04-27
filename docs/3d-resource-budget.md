# 3D Resource Budget (Production)

## Targets

- Mobile FPS: `>= 50`
- LCP: `<= 2.5s`
- First paint scene: show placeholder immediately, load 3D lazily

## Texture Budget

- Per texture upload: prefer WebP, long edge `<= 4096`
- Thumbnail/preview: long edge `<= 2560`
- Home/Product first render preload: max `6` texture URLs
- Non-current patterns: preload nearby entries first, then fallback list

## Runtime Budget

- Canvas bundle loaded by dynamic import (no SSR)
- Low-end devices default to low/medium quality profile
- Keep ambient decor disabled on low profile

## Upload Budget

- Pattern image: `<= 20MB`
- Replace image: `<= 10MB`
- Use object storage for all generated assets in production

## Verification Checklist

- Open homepage on mobile device and confirm smooth interaction
- Switch patterns quickly and verify no long stutter spikes
- Confirm no local disk writes in production logs
- Confirm uploaded assets resolve from `S3_PUBLIC_BASE_URL`
