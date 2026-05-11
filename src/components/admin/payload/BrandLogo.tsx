/**
 * @file BrandLogo — Copaia logo for the Payload login screen
 * @summary Replaces Payload's default logo on /admin/login. Server
 *          component, no client JS, only loaded on the login page.
 *          Wired via `admin.components.graphics.Logo` in payload.config.ts.
 *          Styled by `.admin-brand-logo` rules in admin-brand.css.
 */
import Image from 'next/image'
import { brand } from '@/brand.config'
export function BrandLogo() {
  return (
    <div className="admin-brand-logo">
      <Image
        src="/brand/copaia.png"
        alt={brand.name.he}
        width={140}
        height={210}
        priority
        className="admin-brand-logo__img"
      />
      <div className="admin-brand-logo__name">{brand.name.he}</div>
      <div className="admin-brand-logo__tag">ניהול האתר</div>
    </div>
  )
}
