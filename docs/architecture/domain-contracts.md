# Domain Contracts

## Cart
- `CartLineInput`: `{ skuId: string; quantity: number }`
- Quantity invariant: `1 <= quantity <= 99`
- Merge rule: same `skuId` lines are accumulated then clamped to `99`
- Selection model (client): selected IDs are independent from line existence and must be compacted on line removal

## Order
- `OrderStatus`: `PENDING_PAYMENT | PAID | CANCELLED`
- Checkout preparation returns a computed snapshot:
  - `items[]`: product/pattern naming + unit/subtotal pricing
  - `totalAmountCents`
- Creation must validate against latest stock and published status

## Payment
- `PaymentStatus`: `PENDING | SUCCEEDED | FAILED`
- Lifecycle mapping:
  - `ready_to_pay`: order pending + payment pending
  - `paid`: either order paid or payment succeeded
  - `failed`: payment failed while order not paid
  - `closed`: order cancelled
- Confirmation rules:
  - allowed only in `ready_to_pay` and `failed`
  - repeated confirmation on `paid` is idempotent and returns success path

## Error Contract
- Shared app error shape:
  - `code`: machine-readable enum
  - `message`: user-facing fallback
  - `retryable`: optional hint for client retry UX
- Initial codes:
  - `BAD_REQUEST`, `UNAUTHORIZED`, `NOT_FOUND`
  - `OUT_OF_STOCK`, `ORDER_NOT_PAYABLE`, `PAYMENT_FAILED`, `UNKNOWN`

## Runtime Mapping
- Typed contracts are implemented in:
  - `src/domain/commerce.ts`
  - `src/domain/payment-state-machine.ts`
