# Contributing

Issues, PRs, and questions are welcome. The project is small and pragmatic — keep changes focused, prefer fewer files over more, and follow the conventions below.

## Setup

See [README.md](README.md) for the quick start. In short:

```bash
npm install
cp .env.example .env.local      # set PAYLOAD_SECRET (16+ chars)
npm run dev
```

Bootstrap an admin user via `POST http://localhost:3000/api/dev/create-admin` (only available when `NODE_ENV !== 'production'`).

## Branching and PRs

- Branch from `main`. Use a descriptive name: `feat/...`, `fix/...`, `docs/...`, `refactor/...`.
- Keep PRs small. One bug fix or one feature per PR. Reviewers can apply judgment, not just rubber-stamp.
- The PR description should answer three questions: **what changed**, **why**, **how to test**.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):

```
feat(shop): add price filter to /shop sidebar
fix(cart): drawer no longer collapses on mobile
docs(architecture): document the payment provider lifecycle
refactor(messages): split shop namespace into shop + product
```

Subject under 72 characters, imperative mood, no trailing period.

## Code style

- Read [docs/CONVENTIONS.md](docs/CONVENTIONS.md) before opening a PR. The non-negotiables:
  - Every UI string lives in `src/messages/{he,en}.json`. No hardcoded strings in components.
  - Use `Link`, `useRouter`, `usePathname`, `useSearchParams` from `@/lib/i18n/navigation`. Never import from `next/link` in storefront code — it bypasses the locale prefix.
  - Server pages with translations must call `setRequestLocale(locale)` at the top and `await params` / `await searchParams` (Next.js 16).
  - RTL: use `inset-inline-*`, `start-*` / `end-*`, `ms-*` / `me-*`. No `left:` / `right:` for layout.
  - GSAP animators must use `useGsapScope` from `@/components/motion/GsapScope`.
- Run before pushing:
  ```bash
  npx tsc --noEmit
  npm run lint
  npm run build
  ```
  All three must pass with zero new errors. The build also re-checks `src/app/(payload)/admin/importMap.js`; the `postbuild` hook restores the `VercelBlobClientUploadHandler` line if Payload's regeneration drops it. Don't remove the postbuild hook.

## Open issues to claim

These are the larger pieces of work where contributors can have the most impact:

1. **Design unification.** The home page uses the current theme; `/shop`, `/product/[slug]`, `/cart`, `/checkout`, `/about`, `/contact`, `/account` use a legacy theme. Rebuilding each page in the current theme is the largest open task. The legacy components live alongside the current ones in `src/components/sections/` — `*Motion.tsx` files and the un-suffixed sibling components belong to the legacy theme.
2. **Real payment provider.** Only the mock provider ships. Implement the `PaymentProvider` interface ([src/lib/payments/provider.ts](src/lib/payments/provider.ts)) for a real gateway (Stripe, CardCom, Tranzila, Pelecard, etc.) and register it in [src/lib/payments/index.ts](src/lib/payments/index.ts).
3. **Real email provider.** Same shape — implement [src/lib/email/](src/lib/email/) for Resend, Postmark, SES, or similar.
4. **Order fulfillment workflow.** The `Orders` collection has a `fulfillmentStatus` field with `pending → packed → shipped → delivered` states. There is no admin view that surfaces this as a workflow — orders just live in the Payload admin's standard list. A custom view with bucketed columns would help shop operators.
5. **Migrations over `push: true`.** The Postgres adapter currently runs with `push: true` for fast iteration. Before any production traffic, switch to committed migrations via `payload generate:migration` + `payload migrate`.
6. **Tests.** No test suite ships. Adding Playwright for the critical storefront flows (browse, add to cart, checkout) and Vitest for the `lib/` helpers would lower regression risk.

If you want to take any of these, open an issue first to align on scope.

## Reporting bugs

Use GitHub Issues. Include:

- The route or component you hit the bug on.
- The locale (`he` or `en`).
- The browser console output if any.
- The steps to reproduce.
- For Payload admin issues: the route, the collection, and any errors from the dev server log.

## Reporting security issues

Don't open a public issue. Email the maintainer at the address on the GitHub profile.
