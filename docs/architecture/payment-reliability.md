# Payment Reliability

## State model
- Domain state definitions:
  - `src/domain/commerce.ts`
  - `src/domain/payment-state-machine.ts`
- Lifecycle mapping is derived from order + payment statuses.

## Idempotent confirmation
- Payment confirm action (`src/app/actions/payment.ts`) checks lifecycle first.
- If already paid, action redirects to success directly.
- Transaction path re-checks latest payment row before writing success status.

## Polling fallback
- `src/components/order/PaymentStatusPoller.tsx` polls every 2s, max 30 times.
- Status endpoint: `GET /api/order/[id]/status`.
- On `paid`, user is redirected to success page.
- On timeout, user receives recoverable guidance.

## Telemetry hooks
- `src/lib/monitoring.ts` now records:
  - `payment_confirm_succeeded`
  - `payment_confirm_failed`
  - `order_created`
