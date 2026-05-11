/**
 * @file CategoryGardenLivingGarden — the home-page "Browse the
 *       garden" 5-tile category grid.
 * @summary Server component. Fetches the Payload category list
 *          sorted by `order`, batches a per-category count query so
 *          each tile can render `№ 0X items`, and resolves each tile's
 *          image from Payload's `image` upload field, falling back to
 *          per-slug AI tiles in `/brand/ai/cat-*.jpg`. Each tile shows
 *          the photo as the dominant visual (top 65%) with a small
 *          parchment band at the bottom carrying the count + name —
 *          like a museum specimen card. Reveals on scroll via the
 *          global `.g-reveal` adapter.
 *
 *          . Earlier Living
 *          Garden iteration showed only typographic flower glyphs;
 *          the operator asked for the full photo back. Glyphs dropped, photos
 *          promoted to hero element of each tile.
 */
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/lib/i18n/navigation'
import { getPayloadClient } from '@/lib/payload'
import type { Locale } from '@/lib/i18n/routing'
type Props = {
  locale: Locale
}
type CategoryData = {
  id: number | string
  slug: string
  title: string
  image?: { url?: string; alt?: string } | number | null
}
const AI_CATEGORY_TILES: Record<string, string> = {
  nutrition: '/brand/ai/cat-nutrition.jpg',
  skincare: '/brand/ai/cat-skincare.jpg',
  aloe: '/brand/ai/cat-aloe.jpg',
  beauty: '/brand/ai/cat-beauty.jpg',
  gifts: '/brand/ai/cat-gifts.jpg',
}
const PLACEHOLDER_TILE = '/brand/ai/cat-aloe.jpg'
export async function CategoryGardenLivingGarden({ locale }: Props) {
  const t = await getTranslations({ locale, namespace: 'home.categoryGarden' })
  const payload = await getPayloadClient()
  const catsRes = await payload.find({
    collection: 'categories',
    depth: 1,
    limit: 6,
    sort: 'order',
    locale,
  })
  const categories = catsRes.docs as unknown as CategoryData[]
  if (categories.length === 0) return null
  // Live product count per category — one cheap count query per tile,
  // batched in parallel so the round trip is a single promise wait.
  const counts = await Promise.all(
    categories.map((c) =>
      payload.count({
        collection: 'products',
        where: {
          and: [
            { status: { equals: 'published' } },
            { category: { equals: c.id } },
          ],
        },
      }),
    ),
  )
  const itemsLabel = t('itemsLabel')
  return (
    <section className="g-section g-wrap" data-section="categories">
      <div className="g-reveal">
        <span className="g-kicker">{t('kicker')}</span>
        <h2 className="g-h2" style={{ marginTop: 20 }}>
          {t('title')}
        </h2>
      </div>
      <div className="g-cats">
        {categories.map((c, i) => {
          const count = counts[i]?.totalDocs ?? 0
          // Prefer the Payload-uploaded image; fall back to the AI tile
          // for that slug; last resort, the universal placeholder.
          const payloadImg =
            typeof c.image === 'object' && c.image ? c.image : null
          const imgUrl =
            payloadImg?.url ?? AI_CATEGORY_TILES[c.slug] ?? PLACEHOLDER_TILE
          const alt = payloadImg?.alt ?? c.title
          return (
            <Link
              key={c.id}
              href={{ pathname: '/shop', query: { cat: c.slug } }}
              className="g-cat g-cat--photo g-reveal"
            >
              <div className="g-cat-photo">
                <Image
                  src={imgUrl}
                  alt={alt}
                  fill
                  sizes="(max-width: 900px) 50vw, 20vw"
                  className="g-cat-photo-img"
                />
              </div>
              <div className="g-cat-label">
                <div className="g-cat-count">
                  № {String(count).padStart(2, '0')} {itemsLabel}
                </div>
                <div className="g-cat-name" style={{ marginTop: 6 }}>
                  {c.title}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
