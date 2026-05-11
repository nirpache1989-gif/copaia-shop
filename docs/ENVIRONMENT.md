# Environment setup

## Prerequisites

- **Node.js 20.9+** (Next.js 16 requirement)
- **npm 10+** (ships with Node)

## First-time setup

```bash
git clone https://github.com/nirpache1989-gif/copaia-shop.git
cd copaia-shop
npm install
cp .env.example .env.local
```

Open `.env.local` and set `PAYLOAD_SECRET` to a 32+ byte hex string. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start the dev server:

```bash
npm run dev
```

Open <http://localhost:3000> for the storefront and <http://localhost:3000/admin> for the Payload admin. The first visit to `/admin` prompts you to create the initial admin user. To bootstrap one programmatically:

```bash
curl -X POST http://localhost:3000/api/dev/create-admin \
  -H 'content-type: application/json' \
  -d '{"email":"admin@example.com","password":"admin1234"}'
```

The endpoint is gated on `NODE_ENV !== 'production'`.

## Environment variables

| Variable | Required | Where used | Notes |
|---|---|---|---|
| `PAYLOAD_SECRET` | Yes | `payload.config.ts` | JWT signing secret. Must be 16+ chars. Production-like environments hard-fail at boot if unset. |
| `DATABASE_URI` | No | `payload.config.ts` | Database URL. Defaults to `file:./copaia-dev.db` (SQLite). Postgres URLs (`postgres://...` / `postgresql://...`) auto-select the Postgres adapter. |
| `NEXT_PUBLIC_SITE_URL` | No | metadata, sitemaps, OG tags | Public base URL of the site. Defaults to `http://localhost:3000` in dev. |
| `BLOB_READ_WRITE_TOKEN` | Production | `payload.config.ts` | Vercel Blob storage token. **Auto-injected** when a Blob store is linked in the Vercel dashboard. When set, the `vercelBlobStorage` plugin activates. |
| `PAYMENT_PROVIDER` | Production | `lib/payments/index.ts` | Selects the active payment provider. Defaults to `mock` in dev. **Required in production** — the factory fails closed if unset. |
| `EMAIL_PROVIDER` | No | `lib/email/index.ts` | Selects the active email provider. Defaults to `mock` (logs to console). |

Never commit `.env.local`. The `.env.example` is the committed template.

## Database

### SQLite (default for local dev)

`DATABASE_URI=file:./copaia-dev.db`. Zero config. The database file lives at the project root. To reset:

```bash
npm run reset-db   # stops + deletes copaia-dev.db + ./media/, then restart `npm run dev`
```

### Postgres (production)

Any Postgres provider works (Neon, Supabase, Vercel Postgres, etc.). The connection string lives in `DATABASE_URI`:

```
postgresql://user:password@host/database?sslmode=require
```

The adapter swap happens automatically inside `payload.config.ts` based on the URI shape:

- `file:./...` → SQLite
- `postgres://...` or `postgresql://...` → Postgres

The Postgres adapter currently runs with `push: true` so Drizzle syncs the schema on boot without committed migration files. This is fine for early development. Before the schema sees real production traffic, switch to committed migrations via `payload generate:migration` + `payload migrate`.

## Media storage

Local dev stores uploaded media in `./media/` at the project root (gitignored). Production on Vercel needs persistent storage because the filesystem is ephemeral between serverless invocations.

The default solution is **Vercel Blob** via `@payloadcms/storage-vercel-blob`. To set it up:

1. In the Vercel dashboard: Project → **Storage** → **Create** → **Blob** → name it.
2. Connect the store to your project. Vercel auto-injects `BLOB_READ_WRITE_TOKEN`.
3. Redeploy. On boot, `payload.config.ts` detects the token and activates the plugin. Media uploads now go to Blob automatically.

Free tier: 1 GB storage + 1 TB bandwidth/month. Replace with `@payloadcms/storage-s3` against R2/S3 if you need different limits.

## Deploying to Vercel

1. **Push to GitHub.** `gh repo create` or push to an existing repo.
2. **Import the repo in Vercel.** Use the dashboard (`vercel.com/new`) or `npx vercel` from the CLI.
3. **Set production environment variables:**
   - `PAYLOAD_SECRET` — fresh 32-byte hex, **not** the dev value.
   - `DATABASE_URI` — your production Postgres connection string.
   - `NEXT_PUBLIC_SITE_URL` — `https://yourdomain.com` (or the `.vercel.app` preview URL).
   - `PAYMENT_PROVIDER` — the key for your registered real gateway. Required.
4. **Create a Vercel Blob store** (auto-injects `BLOB_READ_WRITE_TOKEN`).
5. **First deploy.** Build runs `npm run build`. The `postbuild` hook in `package.json` runs `scripts/ensure-importmap.mjs`, which patches `src/app/(payload)/admin/importMap.js` if Payload's regeneration dropped the `VercelBlobClientUploadHandler` line. **Do not remove the postbuild hook** — without it, the admin login can render blank.
6. **Create the production admin user.** Use Payload's first-user-create wizard in the browser, or call `/api/dev/create-admin` with production credentials temporarily in your local env.
7. **Point your custom domain** at Vercel via the Domains tab.

## Switching payment provider (mock → real gateway)

The default is the in-process mock provider. To wire a real gateway:

1. Implement the `PaymentProvider` interface from `src/lib/payments/provider.ts` in a new file under `src/lib/payments/` (e.g. `stripe.ts`, `cardcom.ts`).
2. Register it in the `providers` map in `src/lib/payments/index.ts`.
3. Add gateway env vars to your deploy environment:
   ```
   PAYMENT_PROVIDER=stripe
   STRIPE_SECRET_KEY=...
   STRIPE_WEBHOOK_SECRET=...
   ```
4. Configure the gateway's webhook URL to `https://yourdomain.com/api/webhooks/payment`.
5. Redeploy. `getPaymentProvider()` picks the new provider by the `PAYMENT_PROVIDER` env var. The factory **fails closed** in production — if the var is unset, it throws instead of silently using the mock provider.

## Troubleshooting

- **`Module not found: @payload-config`** — Check that `tsconfig.json` has the `@payload-config` alias and that `src/payload.config.ts` exists.
- **Hebrew text renders as boxes** — The Heebo font didn't load. Check the `next/font/google` import in `src/app/(storefront)/[locale]/layout.tsx` and that `subsets` includes `'hebrew'`.
- **`/admin` 500s** — Usually a missing env var or a DB connection issue. Check the terminal for the actual error.
- **`/admin` renders blank with only the background** — The importMap regression. Run `npm run build` (the postbuild script auto-restores the missing entry) and verify with `git diff src/app/(payload)/admin/importMap.js` returning empty.
- **Hot reload breaks after touching `payload.config.ts`** — Restart `npm run dev`. Payload's config is picked up at boot.
- **Tailwind classes aren't applied** — `src/app/globals.css` might not be imported by your layout. Check the `import` line in `src/app/(storefront)/[locale]/layout.tsx`.
