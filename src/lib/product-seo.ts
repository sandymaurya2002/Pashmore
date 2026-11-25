import type { Product } from '@/types'
import { craftManner } from '@/lib/product-claims'
import { metaDescription, pageTitle } from '@/lib/seo'

/** Product names sometimes already end with the store name. */
export function stripStoreBrand(name: string): string {
  return name.replace(/\s*[|–—-]\s*(pashmore|pushmina)\s*$/i, '').trim()
}

export function productPageTitle(name: string): string {
  return pageTitle(stripStoreBrand(name))
}

/**
 * Meta description from fields the catalogue actually sent. The product's own
 * sentences lead; attributes only fill in what those sentences omit.
 */
export function productMetaDescription(product: Product): string {
  const name = stripStoreBrand(product.name)
  const color = product.colors
    .map((entry) => entry.name.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' and ')
  const pattern =
    product.pattern && !/^solid$/i.test(product.pattern) ? product.pattern.trim() : ''
  const facts = [color, product.material.trim(), pattern].filter(
    (fact) => fact && !name.toLowerCase().includes(fact.toLowerCase()),
  )
  const lead = facts.length ? `${name} — ${facts.join(', ')}.` : `${name}.`
  const tagline = product.tagline.trim()
  const description = product.description.trim()
  const extra = [tagline, description].filter(
    (part, index, all) => part && part !== name && all.indexOf(part) === index && !lead.includes(part),
  )
  return metaDescription([lead, ...extra].join(' '))
}

/** Alt text is replaced only when the catalogue did not supply a real description. */
export function isWeakAlt(alt: string, name: string): boolean {
  const clean = alt.replace(/\s+/g, ' ').trim()
  if (!clean) return true
  const lower = clean.toLowerCase()
  if (lower === name.trim().toLowerCase()) return true
  if (lower === stripStoreBrand(name).toLowerCase()) return true
  if (/\.(jpe?g|png|webp|avif|gif)$/i.test(clean)) return true
  if (/^(image|img|photo|picture|untitled|front|back|primary|thumbnail|\d+)$/i.test(clean)) return true
  return false
}

export function descriptiveProductAlt(
  product: Pick<Product, 'name' | 'material' | 'pattern' | 'colors'>,
  index = 0,
): string {
  const name = stripStoreBrand(product.name)
  const color = product.colors
    .map((entry) => entry.name.trim())
    .filter((entry) => entry && !name.toLowerCase().includes(entry.toLowerCase()))
    .slice(0, 2)
  const pattern =
    product.pattern &&
    !/^solid$/i.test(product.pattern) &&
    !name.toLowerCase().includes(product.pattern.toLowerCase())
      ? product.pattern.trim()
      : ''
  const material =
    product.material.trim() && !name.toLowerCase().includes(product.material.trim().toLowerCase())
      ? product.material.trim()
      : ''
  const details = [...color, material, pattern].filter(Boolean)
  const view = index === 0 ? '' : index === 1 ? 'Detail of ' : `View ${index + 1} of `
  const suffix = details.length ? ` — ${details.join(', ')}` : ''
  return `${view}${name}${suffix}`.replace(/\s+/g, ' ').trim()
}

/** Visible material paragraph. Origin wording follows `craftManner`. */
export function materialAndCraftCopy(product: Product): { lead: string; variation: string } {
  const manner = craftManner(product)
  const origin = product.countryOfOrigin.trim() || 'India'
  const fibre = [product.material.trim(), product.craft.trim()].filter(Boolean).join('. ')
  const originLine =
    manner === 'handwoven'
      ? `Handwoven in ${origin}.`
      : manner === 'handcrafted'
        ? `Handcrafted in ${origin}.`
        : `Made in ${origin}.`
  const variation =
    manner === 'handwoven'
      ? 'Because the yarn is spun and woven by hand, slight variations in weave density, dye depth and fringe length are part of the cloth.'
      : 'Dye depth and fringe length can vary slightly from piece to piece.'
  return {
    lead: [fibre ? `${fibre}.` : '', originLine].filter(Boolean).join(' ').replace(/\.\./g, '.'),
    variation,
  }
}
