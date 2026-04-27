# Cart + Checkout Flow

## Client-side cart behavior
- `src/stores/cart-local-store.ts` keeps local cart lines and selected IDs.
- Storage key strategy:
  - logged-in: `cart_${userId}`
  - guest: `cart_guest`
- `src/components/cart/CartSyncBridge.tsx` hydrates from localStorage on site mount.

## Sync strategy
- Bridge calls `POST /api/cart/sync` with local lines.
- Server route merges cookie cart + local lines and writes canonical cookie.
- Bridge replaces local cache with canonical server response.

## Mutation strategy
- Add-to-cart and quantity/remove actions use optimistic local updates first.
- On server-action failure, client performs rollback to previous local snapshot.
- Server actions still remain source of truth for inventory-sensitive checkout.

## Checkout preparation
- `src/services/order-service.ts` centralizes pre-order validation:
  - SKU existence
  - product published check
  - stock availability
  - total price snapshot
- Checkout page and order creation action both use the same prepare function.
