# Architecture

High-level system design for copaia-shop. For decision rationale see [DECISIONS.md](DECISIONS.md); for code locations see [CODEMAP.md](CODEMAP.md).

## System shape

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Customer browser                           │
│   Storefront (Hebrew/English) ─── Payload admin (admins only)       │
└──────────────────┬──────────────────────────────┬───────────────────┘
                   │                              │
                   │ HTTPS                        │ HTTPS
                   ▼                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Next.js 16 (App Router)                                            │
│                                                                      │
│  ┌─ (storefront)/[locale]/ ──────┐   ┌─ (payload)/ ───────────────┐  │
│  │  src/app/                     │   │  src/app/                  │  │
│  │  • home, shop, product, cart  │   │  • /admin (catch-all)      │  │
│  │  • checkout                   │   │  • /api/[...slug]          │  │
│  │  • /account                   │   │  • /api/graphql            │  │
│  │                               │   │                            │  │
│  │  next-intl (he default RTL)   │   │  Payload RootLayout        │  │
│  │  Heebo + Fraunces + Caveat    │   │  Payload admin views       │  │
│  │  Zustand cart                 │   │  Hebrew + English UI       │  │
│  └───────────────┬───────────────┘   └───────────────┬────────────┘  │
│                  │                                    │              │
│                  └──────────────┬─────────────────────┘              │
│                                 ▼                                    │
│              payload.config.ts  (single-process Payload)             │
│              collections, globals, REST + GraphQL handlers           │
└─────────────────────────┬────────────────────────┬───────────────────┘
                          │                        │
                          ▼                        ▼
                ┌──────────────────┐      ┌──────────────────┐
                │  SQLite (dev)    │      │  Postgres (prod) │
                │  ./copaia-dev.db │      │  via DATABASE_URI│
                └──────────────────┘      └──────────────────┘

           External services (production, optional):
                ┌─ Payment gateway (mock built in; real ones via PaymentProvider) ─┐
                ├─ Email provider (mock built in; real ones via EmailProvider)     ─┤
                └─ Vercel Blob (media) — auto-detected via BLOB_READ_WRITE_TOKEN  ─┘
```

## Route groups

Next.js App Router "route groups" (folders in parens) keep two independent root layouts in one project:

1. **`(storefront)`** — the customer-facing shop. All URLs here are under `/[locale]/...`. The root layout sets `<html lang dir>` based on locale, loads fonts, wraps children in `NextIntlClientProvider`, and mounts Header + Footer.

2. **`(payload)`** — Payload's admin UI and REST/GraphQL API. URLs are `/admin/...` and `/api/...`. The root layout is Payload's own `RootLayout`, which loads its admin CSS and the server-function bridge.

There is no root `src/app/layout.tsx`. Each route group owns its own root. The `src/middleware.ts` matcher excludes `/admin` and `/api` so next-intl never intercepts Payload traffic.

## Data model

```
Products
  type: 'sourced' | 'stocked'       ← stock-tracking toggle
  title (localized), slug, description, price, images, category, tags
  sku, stock, weightGrams           ← optional, mostly relevant for `stocked`
  isFeatured, isNew                 ← merchandising flags
  status: 'draft' | 'published'

Categories  — tree (self-relation), title (localized), slug, image, order
Tags        — flat, title (localized), slug
Media       — Payload native uploads

Users
  role: 'admin' | 'customer'        ← gates admin UI access
  email, name, phone, addresses
  preferredLocale: 'he' | 'en'

Orders
  orderNumber, customer, items[], subtotal, shippingCost, total
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  paymentProvider, paymentRef
  fulfillmentStatus: 'pending' | 'packed' | 'shipped' | 'delivered'
  fulfillmentNotes                  ← operator free-text per order

SiteSettings (Payload global)
  logo, heroImages, announcementBar, whatsappNumber, email, phone
  address, businessTaxId
  social: { instagram, facebook, tiktok }
  shippingRates, freeShippingThreshold
```

`fulfillmentStatus` is deliberately separate from `paymentStatus`: payment tracks **money**, fulfillment tracks **physical goods**. A single order can be `paid` but still `pending` fulfillment.

The `Products.type` discriminator is a stock-tracking toggle, not a sales-model split. `'stocked'` items have meaningful `stock` counts and surface low-stock signals in the admin; `'sourced'` items skip stock tracking. Both flow through the same cart, checkout, and fulfillment pipeline.

## Internationalization

- `src/lib/i18n/routing.ts` — defines `locales: ['he', 'en']`, `defaultLocale: 'he'`, `localePrefix: 'as-needed'` (so `/` is Hebrew, `/en/...` is English).
- `src/lib/i18n/request.ts` — loads messages per locale for server components.
- `src/lib/i18n/navigation.ts` — re-exports `Link`, `redirect`, `useRouter`, etc., pre-wired to the routing config. **Always use this `Link`, never `next/link`** in storefront code — it bypasses the locale prefix.
- `src/middleware.ts` — runs next-intl's middleware, excluding Payload routes.
- `src/messages/{he,en}.json` — all UI strings. Pattern: `namespace.key`. Every key in `he.json` must exist in `en.json` (build-time check via the `IntlMessages` type).

## Payments

Abstracted through `src/lib/payments/provider.ts`:

```ts
interface PaymentProvider {
  readonly id: string
  createPayment(input: PaymentOrderInput): Promise<CreatePaymentResult>
  verifyWebhook(request: Request): Promise<VerifyWebhookResult>
}
```

The only built-in implementation is `mock` (`src/lib/payments/mock.ts`). To wire a real gateway: implement the interface in a new file under `src/lib/payments/`, register it in `src/lib/payments/index.ts`, and set `PAYMENT_PROVIDER=<name>` in your environment.

The factory in `src/lib/payments/index.ts` **fails closed in production**: if `PAYMENT_PROVIDER` is unset and `NODE_ENV === 'production'`, it throws instead of silently using the mock. See [DECISIONS.md ADR-007](DECISIONS.md#adr-007--pluggable-payment--email-provider-abstractions).

Routes (`/api/checkout`, `/api/webhooks/payment`) depend on the interface only — never on a concrete implementation.

## Brand system

`src/brand.config.ts` is the single source of truth for brand data: name, palette, fonts, contact info. The palette is mirrored into CSS variables in `src/app/globals.css` `@theme` block.

These two files must stay in sync manually. If you change a hex in `brand.config.ts`, change the matching `--color-*` line in `globals.css`. See [BRAND.md](BRAND.md) for the customization guide.

## Design and motion

The home page implements the storefront's current visual direction (warm parchment palette, editorial serif, hybrid GSAP + CSS-variable motion). The other storefront pages still use a legacy theme — see [DESIGN.md](DESIGN.md) for the spec and [CONTRIBUTING.md](../CONTRIBUTING.md) for the open work to unify them.

Motion uses two layers:

- **GSAP + ScrollTrigger** for one-shot reveal-on-scroll, wrapped via the `useGsapScope` hook in `src/components/motion/GsapScope.tsx`. Always use the hook — it bundles reduced-motion handling and scope cleanup.
- **Vanilla React + CSS custom properties** for high-frequency cursor and scroll FX (cursor spotlight, card parallax, ambient leaves, header shrink). A `useEffect` writing CSS variables is lighter than spinning up a GSAP tween for every mouse move.

All motion respects `prefers-reduced-motion: reduce`. Reveal-on-scroll falls back to instant visibility; cursor effects opt out of the scroll handler.
