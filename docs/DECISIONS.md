# Architecture Decision Records

A short index of significant decisions baked into this template. Each ADR records what was chosen, why the alternatives were rejected, and what the choice constrains downstream.

| # | Topic | Decision |
|---|---|---|
| [001](#adr-001--payload-cms-3-as-the-cms--admin-ui) | CMS | Payload 3, embedded in the Next.js app |
| [002](#adr-002--nextjs-16-app-router-with-async-params) | Framework | Next.js 16 (App Router, async dynamic APIs) |
| [003](#adr-003--sqlite-for-local-dev-postgres-for-production) | Database | SQLite locally, Postgres in production, picked by URI shape |
| [004](#adr-004--single-users-collection-with-role-discriminator) | Schema | One `Users` collection, role discriminator |
| [005](#adr-005--middleware-stays-as-middlewarets) | Routing | `middleware.ts` over the new `proxy.ts` |
| [006](#adr-006--seed-runs-as-a-dev-only-api-route) | Tooling | Seed via dev-only Next.js API route |
| [007](#adr-007--pluggable-payment--email-provider-abstractions) | Patterns | Provider interfaces with `mock` defaults |
| [008](#adr-008--centralize-product-image-resolution) | Patterns | Single `resolveProductImage()` helper |
| [009](#adr-009--cart-drawer-css-must-live-in-layer-base) | Patterns | Body-scoped rules in `@layer base` so utilities still win |
| [010](#adr-010--no-partial-generatestaticparams-on-nested-dynamic-routes) | Routing | All-or-nothing `generateStaticParams` |
| [011](#adr-011--production-deploy-on-vercel--managed-postgres--blob-storage) | Deploy | Vercel + Postgres + Blob, env-var-driven |
| [012](#adr-012--storefront-visual-direction) | Design | Editorial, light-only palette with hybrid GSAP + CSS motion |

---

## ADR-001 — Payload CMS 3 as the CMS + admin UI

**Decision.** Use Payload 3 embedded into the Next.js app. Collections, admin UI, and storefront all ship from one deployable.

**Why.** A small e-commerce app needs four things from a CMS: typed schemas, an admin panel a non-technical user can run, auth shared with the storefront, and zero external SaaS bills. Payload provides all four, generates the admin UI from the schema, and runs in the same Next.js process so there's a single build target.

**Alternatives rejected.**
- **Sanity** — excellent editor, but a separate deployment, separate auth, and a paid plan past the free tier.
- **Strapi** — older admin UX, separate Node process, more ops surface.
- **Medusa** — commerce-focused but needs its own backend deployment.

**Consequences.** One deployment target, one auth system, schema-driven admin. The cost is staying alert to Payload's peer-dependency constraints on the Next.js version (see ADR-002). Admin UX still needs explicit field labels, help text, and conditional visibility per locale.

---

## ADR-002 — Next.js 16, App Router, with async params

**Decision.** Target Next.js 16.x on the App Router. Treat `params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` as async.

**Why.** Payload 3 requires `>=16.2.2 <17.0.0`. The breaking changes in 16 (async dynamic APIs, Turbopack default, the `middleware → proxy` rename) are tractable and the runtime is current.

**Constraints this imposes.**
- Server components must `await params` and `await searchParams`.
- `cookies()`, `headers()`, `draftMode()` must be awaited.
- The legacy `middleware.ts` path is supported but flagged as deprecated; see ADR-005.

---

## ADR-003 — SQLite for local dev, Postgres for production

**Decision.** Pick the Payload database adapter from the shape of `DATABASE_URI`:

- `postgres://...` or `postgresql://...` → `postgresAdapter`
- anything else (or unset) → `sqliteAdapter` writing to `./copaia-dev.db`

**Why.** Local dev should boot with zero credentials. Production needs a real database. A single env var selects between them with no `if (NODE_ENV === 'production')` branches in code.

**Schema sync.** Postgres runs with `push: true` so Drizzle syncs the schema on boot without committed migration files. This is appropriate for early development. Switch to `payload generate:migration` + `payload migrate` before the schema sees real production traffic — push mode is not safe for breaking changes against live data.

**Consequences.** Local dev works offline. Schema differences between SQLite and Postgres are mostly abstracted by Payload but should be smoke-tested against Postgres before any production ship. Swapping to MongoDB or another adapter is a one-file change in `src/payload.config.ts`.

---

## ADR-004 — Single `Users` collection with role discriminator

**Decision.** One `Users` auth collection with `role: 'admin' | 'customer'`. Admin panel access is gated on `role === 'admin'`. Customer-only fields (phone, addresses, locale preference) are hidden from admins via Payload's `admin.condition`.

**Why.** Two collections (`Admins` + `Customers`) double the auth surface, double the login flows, and complicate cross-collection lookups. A discriminated union in one table maps cleanly to typical small-shop reality: one or two admins, many customers.

**Trade-off.** If the project ever needs complex RBAC (multiple admin tiers, customer accounts with sub-users, organization billing), splitting becomes worth the cost. For a single-operator shop it stays inverted: keep one collection.

---

## ADR-005 — Middleware stays as `middleware.ts`

**Decision.** Keep `src/middleware.ts`. Do not rename to `proxy.ts`.

**Why.** Next.js 16 deprecated `middleware.ts` in favor of `proxy.ts`, but `proxy.ts` only supports the Node.js runtime — `middleware.ts` supports both Node and Edge. The only middleware in this project is next-intl's locale routing, which runs fine on either.

**Consequences.** A deprecation warning in dev logs. When `middleware.ts` actually goes away in a future Next major, the migration is a rename plus a small signature tweak.

---

## ADR-006 — Seed runs as a dev-only API route

**Decision.** Seed logic lives in `src/lib/seed.ts` exporting `runSeed(payload)`. A dev-gated route at `src/app/(payload)/api/dev/seed/route.ts` calls `getPayload({ config })` and invokes the seeder. The route returns `403` when `NODE_ENV === 'production'`.

**Why.** A standalone CLI seeder needs its own ESM/CJS interop with Payload's internals (`tsx`, `payload run`, `swc-node/register` all hit different breakage). Running inside Next.js's request pipeline reuses Payload's already-working module loader. There's no extra transpiler dependency, no second Payload instance, no chance of races against a running dev server.

**Workflow.** `npm run dev` → `curl localhost:3000/api/dev/seed` (or visit the URL) → `npm run dev` reads the seeded data on next request.

**Consequences.** Production never reachable for the seed route. Production data load (if needed) goes through Payload migrations or the admin UI — not this endpoint.

---

## ADR-007 — Pluggable payment + email provider abstractions

**Decision.** Two parallel provider interfaces:

- `src/lib/payments/` — `PaymentProvider` interface, `mock` implementation, factory `getPaymentProvider()` keyed on `PAYMENT_PROVIDER` env var.
- `src/lib/email/` — `EmailProvider` interface, `mock` implementation (logs to console), factory `getEmailProvider()` keyed on `EMAIL_PROVIDER` env var.

Routes, pages, and `lib/checkout.ts` depend on the interface only.

**Why.** A new project rarely has payment or email credentials on day one. The abstraction lets the entire checkout flow run end-to-end in local dev with zero external accounts, then swap to a real gateway with one new file plus an env var.

**Stub behavior.** Real-provider stubs throw with a clear "not implemented" message rather than silently no-op'ing. A misconfigured production deploy fails loudly.

**Consequences.** Adding a provider (Stripe, CardCom, Resend, etc.) is a new file plus one factory line. The factory branches on env, never on `NODE_ENV` — no dev paths leak into production.

---

## ADR-008 — Centralize product image resolution

**Decision.** Every component that renders a product image imports `resolveProductImage(product)` from `src/lib/product-image.ts`. The helper handles fallbacks (Media URL → static override → placeholder) in one place. Cards, the cart drawer, the product detail page, and order line items all share the same resolver.

**Why.** Without a single resolver, image fallbacks drift. The product card might use one fallback, the cart snapshot another, the order receipt a third. When the underlying media setup changes (e.g., enabling Vercel Blob), every consumer needs to be touched. Centralization is one import per component and one edit point for the team.

**Consequences.** Tight coupling on `lib/product-image.ts` from every product-image consumer. The benefit (no drift, atomic config flip) outweighs the coupling cost.

---

## ADR-009 — Cart drawer CSS must live in `@layer base`

**Decision.** Body-level styles in `globals.css` go inside `@layer base` and explicitly exclude `[role="dialog"]`:

```css
@layer base {
  body > *:not([role="dialog"]) {
    position: relative;
    z-index: 2;
  }
}
```

**Why.** Tailwind v4's `@import "tailwindcss"` puts every utility into `@layer utilities`. Unlayered styles win against any layered styles regardless of selector specificity. An unlayered `body > *` rule with `position: relative` will silently override a `.fixed` utility on a modal, collapsing it into document flow with zero height — invisible to the user, hard to spot in DOM inspection.

**Rule.** All custom CSS in `globals.css` defaults to `@layer base`, `@layer components`, or `@layer utilities` as appropriate. Never write unlayered rules in a Tailwind v4 project.

---

## ADR-010 — No partial `generateStaticParams` on nested dynamic routes

**Decision.** For any route with a nested dynamic segment (e.g., `[locale]/product/[slug]`, `[locale]/account/orders/[id]`), either return the full `(locale × slug)` matrix from `generateStaticParams` or omit the function entirely. **Returning only `{ locale }` is forbidden.**

**Why.** Next.js classifies a route as `●` SSG-eligible whenever `generateStaticParams` returns anything. With partial params, Next has no concrete second-segment value at build time and falls back to "generate on first request, then cache". The first request renders inside Next's static-generation context, which disallows `headers()`. next-intl's `setRequestLocale` reads `headers()` via `AsyncLocalStorage` and throws `DYNAMIC_SERVER_USAGE` — the user gets a generic 500.

The bug only surfaces under `next build && next start` or in Vercel production. `npm run dev` renders dynamically regardless of `generateStaticParams`, so this class of bug stays latent until prod.

**Enforcement.**
- This rule lives in [CONVENTIONS.md](./CONVENTIONS.md) under "generateStaticParams — all or nothing".
- A CI step in `.github/workflows/ci.yml` greps every storefront page for `routing.locales.map` inside a nested dynamic route and fails the build on a match.
- Per-file comments on the affected pages point future contributors back here.

**Consequences.** Every storefront dynamic route is `ƒ` Dynamic, not `●` SSG. Cold-start latency on the first request for a slug is marginally higher than a prerendered page, but well within tolerance for a small shop and avoids an entire class of runtime 500s. True SSG is still possible — it just requires iterating Payload in `generateStaticParams` and emitting the full matrix.

---

## ADR-011 — Production deploy on Vercel + managed Postgres + Blob storage

**Decision.** The reference deploy targets Vercel with:

- **Database:** managed Postgres (Neon, Supabase, Vercel Postgres, or any provider whose URL fits `postgresql://...`).
- **Media:** Vercel Blob via `@payloadcms/storage-vercel-blob`, conditionally added to Payload's `plugins` array only when `BLOB_READ_WRITE_TOKEN` is set.
- **Build:** Vercel's Next.js preset with `vercel.json` pinning `framework: nextjs` so the preset can't be auto-misdetected.

**Why.** Same vendor as Next.js, native integration, generous free tier. The conditional Blob plugin means local dev keeps writing to `./media/` (gitignored) without needing a Blob token; production picks it up automatically when Vercel injects the env var.

**Postbuild guard.** `scripts/ensure-importmap.mjs` runs after `npm run build` and patches `src/app/(payload)/admin/importMap.js` if Payload's regeneration dropped the `VercelBlobClientUploadHandler` line. This happens when `BLOB_READ_WRITE_TOKEN` is unset at build time. Removing the guard is a foot-gun — admin login will silently render blank in production.

**Swapping platforms.** Migrating to Fly.io, Railway, or self-hosted requires (a) a new database URL, (b) a different storage plugin (or `@payloadcms/storage-s3` against R2), (c) a new build target. Nothing architectural changes.

---

## ADR-012 — Storefront visual direction

**Decision.** Light-only editorial palette, serif display type (Fraunces), compact body sans (Heebo for Hebrew, Source Serif 4 for English long-form). Motion uses a hybrid:

- **GSAP + ScrollTrigger** for one-shot reveal-on-scroll.
- **Vanilla React + CSS custom properties** for high-frequency cursor and scroll FX (cursor spotlight, card parallax, ambient leaves, header shrink).

Dark mode is intentionally disabled.

**Why.** GSAP carries the full reveal-on-scroll machinery (ScrollTrigger, batching, reduced-motion handling) cheaply on top of React. For per-frame cursor tracking, a `useEffect` writing CSS variables is lighter than spinning up a Tween for every mouse move — and the CSS interpolation runs on the compositor thread.

Light-only avoids the complexity of inverting an editorial palette. Adding dark mode later requires a new palette pass, not just a class toggle.

**Tokens.** All visual tokens live in `src/app/globals.css` `@theme` block (Tailwind v4 native) with semantic names (`--g-bg`, `--g-ink`, `--g-paper`, `--g-leaf`, `--g-ember`, `--g-mute`, `--g-rule`). Brand-customizable values that drive code (logo path, fonts, contact info) live in `src/brand.config.ts`.

**Reduced motion.** All motion respects `prefers-reduced-motion: reduce`. The reveal-on-scroll primitive bails out to instant visibility; cursor effects opt out of the scroll handler.
