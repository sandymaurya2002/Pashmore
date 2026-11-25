import type { Product } from '@/types'

/**
 * Fibre and craft claims that are allowed to appear in titles, keywords and
 * on-page copy. A product is described as pure Pashmina, handwoven or
 * handcrafted only when its own fields say so.
 */
export function isPurePashmina(product: Pick<Product, 'material' | 'materialSlug'>): boolean {
  const slug = product.materialSlug.trim().toLowerCase()
  const material = product.material.trim().toLowerCase()
  if (!slug && !material) return false
  if (slug.includes('semi') || material.includes('semi')) return false
  if (slug.includes('blend') || slug.includes('silk') || slug.includes('wool')) return false
  if (slug === 'pure-pashmina') return true
  return /\bpure pashmina\b/.test(material)
}

export function isPashminaFamily(product: Pick<Product, 'material' | 'materialSlug'>): boolean {
  const slug = product.materialSlug.trim().toLowerCase()
  const material = product.material.trim().toLowerCase()
  return slug.includes('pashmina') || material.includes('pashmina')
}

/** How the product itself describes its making. Never inferred from the brand. */
export function craftManner(
  product: Pick<Product, 'craft' | 'badges'>,
): 'handwoven' | 'handcrafted' | 'unspecified' {
  const craft = product.craft.toLowerCase()
  if (/hand[\s-]?(woven|spun)|handloom|charkha/.test(craft)) return 'handwoven'
  if (product.badges.includes('handcrafted') || /hand[\s-]?craft|hand[\s-]?embroider/.test(craft)) {
    return 'handcrafted'
  }
  return 'unspecified'
}
