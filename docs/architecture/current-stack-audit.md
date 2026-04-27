# Current Stack Audit

## Runtime and Framework
- Web app uses `Next.js 16` App Router with `React 19` and `TypeScript`.
- Data access is handled by `Prisma` with `SQLite` datasource in local/dev mode.
- Styling uses global CSS + Tailwind utility classes.

## Business Modules in Place
- **Catalog + preview**: site homepage and product pattern preview are implemented in `src/app/(site)/page.tsx` and `src/components/quilt-shop-client.tsx`.
- **Cart**: cookie-based cart persistence in `src/lib/cart.ts`; mutations via server actions in `src/app/actions/cart.ts`.
- **Checkout + order creation**: synchronous validation and order creation in `src/app/actions/checkout.ts`.
- **Payment**: mock provider pipeline in `src/lib/payments/*` and payment submit action in `src/app/actions/payment.ts`.
- **Admin**: product/pattern/order management under `src/app/(admin)/admin/(dashboard)`.

## Reusable Capabilities
- Server Actions already provide secure mutation boundary for cart/order/payment.
- `next-auth` integration and role-based admin path are available for future customer auth extension.
- Existing DB schema already contains Order/OrderItem/Payment entities.
- Pattern analytics routes (`/api/analytics/*`) demonstrate API route conventions and telemetry insertion points.

## Current Gaps Against Long-Term Plan
- No explicit domain layer (`domain/service/store` split) yet.
- Cart selection state, cross-device merge, and local draft sync are not standardized.
- Payment lifecycle lacks explicit finite-state transitions and client polling recovery.
- Engineering guardrails are partial: ESLint exists, but no Prettier/Husky/lint-staged/Vitest baseline.
- Error code contract and monitoring hooks are not centralized.

## Migration Constraints (Do Not Break)
- Keep App Router + Server Actions architecture; avoid framework migration in this phase.
- Preserve cookie cart compatibility (`quilt_cart_v1`) to avoid checkout regressions.
- Keep current order statuses (`PENDING_PAYMENT`, `PAID`) operational while introducing typed wrappers.
- Keep mock payment provider path functional for test/staging.

## Recommended Incremental Path
1. Add domain contracts as a non-breaking layer around existing string statuses.
2. Add engineering baseline (format/lint/test hooks + monitoring adapter).
3. Refactor cart/checkout through additive APIs and client sync bridge.
4. Harden payment with transition guards, polling endpoint, and idempotent confirmation.
