# Engineering Baseline

## Quality Gates
- ESLint: `npm run lint`
- Prettier write/check: `npm run format`, `npm run format:check`
- Pre-commit hook: `.husky/pre-commit` runs `lint-staged`
- Staged file checks:
  - Prettier on JS/TS/JSON/MD/CSS
  - ESLint auto-fix on TS/TSX

## Testing Baseline
- Test runner: Vitest (`vitest.config.ts`)
- Environment: `jsdom`
- Setup file: `src/test/setup.ts`
- Sample domain test: `src/domain/payment-state-machine.test.ts`

## Monitoring Adapter
- `src/lib/monitoring.ts` is a centralized event reporting facade.
- Current implementation logs to console.
- Future integration (Sentry/Fundebug) only requires replacing adapter internals.

## Env Contract
- `.env.example` now documents:
  - `SENTRY_DSN`
  - `NEXT_PUBLIC_APP_ENV`
