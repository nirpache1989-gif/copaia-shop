/**
 * Payment provider factory.
 *
 * Returns the active provider based on `process.env.PAYMENT_PROVIDER`.
 *
 * **Fail-closed in production.** If `PAYMENT_PROVIDER` is unset and
 * `NODE_ENV === 'production'`, the factory throws. The customer sees a
 * "payment not configured" error instead of a silent fake success — a
 * misconfigured deploy will not quietly accept payments that never
 * reach a real gateway.
 *
 * Behavior:
 * - `PAYMENT_PROVIDER` set explicitly → use it (including `mock` for
 *   local end-to-end tests).
 * - Unset and `NODE_ENV === 'production'` → throw.
 * - Unset and `NODE_ENV !== 'production'` → default to `mock` so
 *   `npm run dev` works offline.
 *
 * Adding a real gateway: implement the `PaymentProvider` interface in
 * a new file under `src/lib/payments/`, register it in the `providers`
 * map below, set `PAYMENT_PROVIDER=<name>` in your environment, and
 * deploy.
 *
 * `isMockPaymentProvider()` returns `true` when the active provider is
 * the in-process mock. The checkout UI uses it to render the
 * "test checkout" notice.
 */
import type { PaymentProvider } from './provider'
import { mockProvider } from './mock'
const providers: Record<string, PaymentProvider> = {
  mock: mockProvider,
  // Add real providers here, e.g.:
  // stripe: stripeProvider,
  // cardcom: cardcomProvider,
}
function resolveKey(): string {
  const raw = process.env.PAYMENT_PROVIDER
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim().toLowerCase()
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'PAYMENT_PROVIDER is not set. Refusing to default to the mock provider in production — a real gateway must be configured before accepting real orders. Set PAYMENT_PROVIDER in your environment and redeploy.',
    )
  }
  return 'mock'
}
export function getPaymentProvider(): PaymentProvider {
  const key = resolveKey()
  const provider = providers[key]
  if (!provider) {
    throw new Error(
      `Unknown PAYMENT_PROVIDER="${key}". Supported: ${Object.keys(providers).join(', ')}`,
    )
  }
  return provider
}
/**
 * True when the active provider is the in-process mock. The checkout
 * UI uses this to decide whether to render the "test checkout, no real
 * payment" disclaimer. Returns `false` if `PAYMENT_PROVIDER` is unset
 * in production (the factory would throw — we report "not mock" to
 * avoid double-error).
 */
export function isMockPaymentProvider(): boolean {
  try {
    return resolveKey() === 'mock'
  } catch {
    return false
  }
}
export type { PaymentProvider } from './provider'
