/**
 * Brand configuration — single source of truth.
 *
 * Every brand-level constant (name, palette, fonts, contact info, social
 * links) lives here. Changing the shop's identity is a one-file change:
 * edit this file and downstream consumers (header, footer, emails, SEO
 * metadata, Tailwind theme) pick it up.
 *
 * Rules:
 * - Never hardcode brand colors in components. Import from this file or
 *   use the Tailwind utility classes that reference the CSS variables.
 * - Never hardcode contact info in components. Read it from here.
 * - New brand-level constants belong here, not inline in a component.
 *
 * Color tokens are also exposed as CSS variables in `src/app/globals.css`
 * via the Tailwind v4 `@theme` block. If you change a hex here, update
 * the matching `--color-*` line in `globals.css` (or wire up a build
 * step that syncs them).
 *
 * See: docs/BRAND.md for the customization guide.
 */
export const brand = {
  /** Brand name in each script. */
  name: {
    he: 'קופאה',
    en: 'Copaia',
  },
  /** Short tagline shown under the wordmark. */
  tagline: {
    he: 'מסחר דו-לשוני, RTL מלא',
    en: 'Bilingual commerce, RTL-first',
  },
  /** Longer one-liner for hero sections and meta descriptions. */
  description: {
    he: 'תבנית פתוחת-קוד למסחר דו-לשוני (עברית + אנגלית) על Next.js + Payload',
    en: 'An open-source bilingual (Hebrew + English) e-commerce starter on Next.js + Payload',
  },
  /**
   * Color palette.
   *
   * Light-only by design. The light tokens here are mirrored as CSS
   * variables in `globals.css` so emails (which read `brand.colors.*`
   * directly) and the storefront (which reads `var(--color-*)`) stay in
   * sync.
   */
  colors: {
    primary: '#2D4F3E',
    primaryDark: '#183329',
    accent: '#0E5E3E',
    accentDeep: '#8B5A2B',
    background: '#F6EFDC',
    /** Lighter parchment for cards and inputs that need to lift off the
     *  main canvas. Pure white (`surface`) is reserved for image viewports
     *  where transparent product PNGs need maximum contrast. */
    surfaceWarm: '#FDF8E8',
    surface: '#FFFFFF',
    foreground: '#1A1F14',
    muted: '#6F6450',
    border: '#E4D7B0',
  },
  /**
   * Fonts loaded via `next/font/google` in the storefront layout. CSS
   * variable names are set there and referenced by Tailwind utilities
   * in `globals.css`.
   */
  fonts: {
    sans: 'Heebo',                // Hebrew + Latin body
    display: 'Fraunces',          // editorial serif
    body: 'Source Serif 4',       // Latin body serif
    accent: 'Caveat',             // handwritten callouts
    mono: 'JetBrains Mono',       // kicker eyebrows + numeric badges
  },
  /**
   * Contact info. Replace placeholders with real values before launch.
   * Used in: Footer, Contact page, invoices, email templates.
   */
  contact: {
    phone: '',
    whatsapp: '', // E.164 without leading + (e.g. 972501234567)
    email: 'hello@example.com',
    address: '',
    businessTaxId: '',
  },
  /**
   * Social links. Empty strings hide the platform from the footer
   * automatically.
   */
  social: {
    instagram: '',
    facebook: '',
    tiktok: '',
  },
  /** Internationalization. Hebrew is default; English is secondary. */
  locales: {
    default: 'he',
    supported: ['he', 'en'] as const,
  },
} as const
export type BrandLocale = (typeof brand.locales.supported)[number]
