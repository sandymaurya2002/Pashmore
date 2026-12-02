import { beforeEach, describe, expect, it, vi } from 'vitest'

import { collectionKeywords, productKeywords } from '@/lib/keywords'
import { collectionSeoMap } from '@/lib/page-seo'
import { isPurePashmina } from '@/lib/product-claims'
import { isWeakAlt, productMetaDescription, productPageTitle, productSearchTitle } from '@/lib/product-seo'
import { normalizeProduct } from '@/lib/normalize/catalog'
import type { Product } from '@/types'
import { WORKER_ORIGIN, workerProduct } from './helpers'

beforeEach(() => {
  vi.stubEnv('CLOUDFLARE_API_URL', WORKER_ORIGIN)
  vi.stubEnv('CLOUDFLARE_R2_PUBLIC_URL', 'https://media.test')
  vi.stubEnv('IMAGE_REMOTE_HOSTS', '')
})

function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p',
    slug: 'sample',
    name: 'Sample Shawl',
    tagline: 'A quiet drape.',
    description: 'Woven for everyday wear.',
    story: [],
    gender: 'women',
    categorySlug: 'shawls',
    collectionSlugs: [],
    material: 'Semi Pashmina',
    materialSlug: 'semi-pashmina',
    pattern: 'Solid',
    patternSlug: 'solid',
    craft: '',
    price: 4900,
    currency: 'INR',
    availableInRegion: true,
    images: [],
    colors: [{ name: 'Navy', slug: 'navy', hex: '#123' }],
    sizes: [],
    variants: [],
    inventory: 1,
    badges: [],
    specifications: [],
    careInstructions: [],
    countryOfOrigin: 'India',
    publishedAt: '2026-01-01',
    popularity: 1,
    ...overrides,
  }
}

describe('collection keyword mapping', () => {
  it('gives each commercial page a distinct primary keyword', () => {
    const primaries = Object.values(collectionSeoMap).map((entry) => entry.primary)
    expect(new Set(primaries).size).toBe(primaries.length)
  })

  it('puts that primary first in the collection keyword list and keeps titles unique', () => {
    const titles = new Set<string>()
    const descriptions = new Set<string>()
    for (const [slug, seo] of Object.entries(collectionSeoMap)) {
      const fold = (value: string) => value.toLowerCase().replace(/['’]/g, '')
      expect(collectionKeywords(slug)[0]).toBe(seo.primary)
      expect(fold(seo.title)).toContain(fold(seo.primary.split(' ').slice(0, 2).join(' ')))
      expect(titles.has(seo.title)).toBe(false)
      expect(descriptions.has(seo.description)).toBe(false)
      titles.add(seo.title)
      descriptions.add(seo.description)
      expect(seo.title.length).toBeLessThanOrEqual(70)
      expect(seo.description.length).toBeGreaterThan(80)
      expect(seo.description.length).toBeLessThanOrEqual(170)
    }
  })
})

describe('product claims', () => {
  it('does not call semi pashmina pure', () => {
    const semi = product()
    expect(isPurePashmina(semi)).toBe(false)
    expect(productKeywords(semi).some((keyword) => keyword.includes('pure pashmina'))).toBe(false)
    expect(productKeywords(semi)).toContain('semi pashmina')
  })

  it('allows pure pashmina only when the material says so', () => {
    const pure = product({
      name: 'Ivory Heritage Shawl',
      material: 'Pure Pashmina',
      materialSlug: 'pure-pashmina',
      gender: 'women',
    })
    expect(isPurePashmina(pure)).toBe(true)
    expect(productKeywords(pure)).toContain('pure pashmina')
  })

  it('does not add handwoven keywords without a craft claim', () => {
    expect(productKeywords(product())).not.toContain('handwoven in kashmir')
    expect(
      productKeywords(product({ craft: 'Handwoven on a wooden loom', badges: ['handcrafted'] })),
    ).toContain('handwoven in kashmir')
  })

  it('strips a repeated store name from the title', () => {
    expect(productPageTitle('Emerald Scarf for Men | PASHMORE')).toBe('Emerald Scarf for Men | Pashmore')
  })

  it('prefers an admin SEO title and otherwise builds one', () => {
    expect(productSearchTitle(product())).toBe('Sample Shawl | Pashmore')
    expect(
      productSearchTitle(product({ seo: { title: 'Navy Semi Pashmina Shawl' } })),
    ).toBe('Navy Semi Pashmina Shawl | Pashmore')
    expect(productSearchTitle(product({ seo: { title: 'Navy Shawl | Pashmore' } }))).toBe(
      'Navy Shawl | Pashmore',
    )
  })

  it('builds a description from the product’s own fields', () => {
    const description = productMetaDescription(
      product({ name: 'Rose Red Diamond Weave Semi-Pashmina Scarf', pattern: 'Diamond', patternSlug: 'diamond' }),
    )
    expect(description.toLowerCase()).toContain('semi pashmina')
    expect(description.toLowerCase()).not.toContain('pure pashmina')
    expect(description.length).toBeLessThanOrEqual(158)
  })

  it('keeps a written alt and replaces an alt that only repeats the name', () => {
    expect(isWeakAlt('Front view', 'Ivory Heritage Pashmina Shawl')).toBe(false)
    expect(isWeakAlt('Ivory Heritage Pashmina Shawl', 'Ivory Heritage Pashmina Shawl')).toBe(true)
    const normalized = normalizeProduct({
      ...workerProduct,
      images: [{ url: '/media/products/a.jpg', alt: workerProduct.name, isPrimary: true }],
    })!
    expect(normalized.images[0]?.alt).not.toBe(workerProduct.name)
    expect(normalized.images[0]?.alt.toLowerCase()).toContain('ivory')
    expect(normalized.images[0]?.alt.toLowerCase()).toContain('pure pashmina')
  })
})
