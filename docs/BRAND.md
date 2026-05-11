# Brand customization

The default brand is "Copaia" (קופאה), but every brand-level value lives in two files you can change to match your own shop:

1. `src/brand.config.ts` — TypeScript constants (name, tagline, contact info, social links, font family choices, locale set).
2. `src/app/globals.css` — Tailwind v4 `@theme` block with the matching CSS variables.

These two files must stay in sync manually. If you change a color in `brand.config.ts`, change the matching `--color-*` line in `globals.css`.

## Name and tagline

Set in `brand.config.ts`:

```ts
name: {
  he: 'קופאה',
  en: 'Copaia',
},
tagline: {
  he: 'מסחר דו-לשוני, RTL מלא',
  en: 'Bilingual commerce, RTL-first',
},
```

These flow into `<title>` suffixes, email subjects, admin chrome, the header wordmark, and the footer.

## Palette

Defined in `brand.config.ts` and mirrored into CSS variables in `globals.css`. Light-only by design.

| Token | Default | Where used |
|---|---|---|
| `primary` | `#2D4F3E` | Buttons, links, highlights |
| `primary-dark` | `#183329` | Hover, dark headings |
| `accent` | `#0E5E3E` | Tags, price, badges |
| `accent-deep` | `#8B5A2B` | Secondary accents |
| `background` | `#F6EFDC` | Page background |
| `surface-warm` | `#FDF8E8` | Cards, inputs |
| `surface` | `#FFFFFF` | Product image viewports |
| `foreground` | `#1A1F14` | Body text |
| `muted` | `#6F6450` | Muted text, captions |
| `border` | `#E4D7B0` | Dividers, borders |

The theme also defines a parallel `--g-*` token set (`--g-bg`, `--g-leaf`, `--g-ember`, `--g-paper`, etc.) used by the home page's current visual direction. See [DESIGN.md](DESIGN.md) for the full role of each token.

## Fonts

Loaded via `next/font/google` in the storefront layout:

| Token | Family | Use |
|---|---|---|
| `sans` | Heebo | Hebrew + Latin body |
| `display` | Fraunces | Editorial serif headlines |
| `body` | Source Serif 4 | Long-form Latin body |
| `accent` | Caveat | Handwritten callouts (notes, specimen labels) |
| `mono` | JetBrains Mono | Kicker eyebrows and numeric badges |

To swap a font:
1. Update `brand.config.ts`.
2. Update the `next/font/google` import in `src/app/(storefront)/[locale]/layout.tsx`.
3. Verify the CSS variable name (e.g. `--font-display`) matches what's referenced in `globals.css`.

## Logo

The default logo is `public/brand/copaia.png` (transparent PNG, suitable for any background). Replace it in place:

1. Drop your file at `public/brand/copaia.png`.
2. The header, footer, admin login, admin sidebar, and Payload meta icon all point at this single path. No code change needed.

A `.jpg` variant lives at `public/brand/logo.jpg` for places that need an opaque source.

## Images

The repository ships sample illustrations under `public/brand/ai/`:

- **Category tiles** (`cat-*.jpg`) — fallback backgrounds for category cards when no image is uploaded.
- **Hero, story, about** (`herobg3.jpg`, `about-hero.jpg`) — landing-page backgrounds.
- **Empty states** (`empty-shop.jpg`, `empty-404.jpg`, `cart-empty.jpg`) — illustrations for empty grids.
- **Product placeholder** (`product-placeholder.jpg`) — shown when a product has no image.

When the admin uploads a real image to a category via Payload, that takes precedence over the fallback automatically.

## Contact info, social

Set in `brand.config.ts`:

```ts
contact: {
  phone: '',
  whatsapp: '',
  email: 'hello@example.com',
  address: '',
  businessTaxId: '',
},
social: {
  instagram: '',
  facebook: '',
  tiktok: '',
},
```

Empty social handles auto-hide from the footer.

## i18n constraint

Every brand-level string that appears in the UI must be reachable from `src/messages/{he,en}.json`. Hardcoding a brand string in a component will break locale switching. The single exception is the brand `name` and `tagline` from `brand.config.ts`, which are surfaced through next-intl as runtime constants but never localized themselves — they're identity, not copy.
