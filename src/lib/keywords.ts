import { craftManner, isPashminaFamily, isPurePashmina } from '@/lib/product-claims'
import type { BlogCategorySlug, BlogPost, Product } from '@/types'

/**
 * Search keyword library.
 *
 * The brand is spelled "Pashmore"; the product people search for is spelled
 * "Pashmina" (and misspelled a dozen ways). Both have to be covered: brand
 * terms so the store wins navigational searches, product terms so it ranks for
 * what customers actually type.
 *
 * These lists feed JSON-LD and the keyword workspace. They are not written
 * into a meta keywords tag. Rankings come from titles, H1s and page copy —
 * keep the misspellings here and out of visible text.
 */

/** Navigational searches for the store itself. */
export const brandKeywords = [
  'pashmore',
  'pashmore shawls',
  'pashmore kashmir',
  'pashmore online',
  'pashmore store',
  'pashmore srinagar',
] as const

/** Alternate brand names for Organization / WebSite JSON-LD. */
export const brandAlternateNames = [
  'Pashmore Kashmir',
  'Pashmore Shawls',
  'Pashmore Textiles',
] as const

/** Common misspellings and transliterations of the product name. */
export const spellingVariants = [
  'pashmina',
  'pashmeena',
  'pashmena',
  'pasmina',
  'pashmeena shawl',
  'pasmina shawl',
  'pashmina shawl',
  'pashm',
  'pashm shawl',
  'stols',
] as const

/** The head terms — the product itself. */
export const pashminaKeywords = [
  'pashmina shawl',
  'pashmina shawls',
  'buy pashmina shawl online',
  'pashmina shawl price',
  'pure pashmina shawl',
  'kashmiri pashmina shawl',
  'original pashmina shawl',
  'luxury pashmina shawls',
  'authentic kashmiri pashmina',
  'pashmina stole',
  'pashmina scarf',
  'pure pashmina',
  'real pashmina shawl',
  'genuine pashmina',
  'handwoven pashmina',
  'hand spun pashmina',
  'changthangi pashmina',
  'pashmina wrap',
  'cashmere',
  'cashmere shawl',
  'pashmina shawl online india',
  'best pashmina shawl',
  'best shawl in india',
  'best pashmina shawl in india',
  'pashmina shawl in india',
  'pashmina in kashmir',
  'pashmina shawl kashmir',
] as const

export const kashmiriKeywords = [
  'kashmiri shawl',
  'kashmiri shawls',
  'kashmiri shawls online',
  'kashmiri shawl online',
  'kashmiri pashmina shawl',
  'kashmiri shawls for women',
  'kashmiri shawls for men',
  'kashmiri scarf',
  'kashmiri stole',
  'shawls from kashmir',
  'kani shawl',
  'kani pashmina shawl',
  'sozni shawl',
  'sozni embroidered shawl',
  'jamawar shawl',
  'tilla embroidery',
  'kashmiri embroidery',
  'kashmiri handicrafts',
  'handloom shawl',
  // Common misspelling. Keyword data only — never visible page copy.
  'cashmiri shawl',
  'cashmiri shawls',
  'pashmina in kashmiri shawl',
  'pashmina kashmiri shawl',
  'best kashmiri shawl',
  'best kashmiri shawl in india',
  'best shawl in kashmir',
  'kashmiri shawl in india',
] as const

/** Every Semi Pashmina query the shop should be understood for. */
export const semiPashminaKeywords = [
  'semi pashmina',
  'semi pashmina shawl',
  'semi pashmina shawls',
  'semi pashmina shawls online',
  'semi pashmina shawl price',
  'semi pashmina shawl price in india',
  'buy semi pashmina shawl online',
  'buy semi pashmina shawl',
  'semi pashmina stole',
  'semi pashmina scarf',
  'semi pashmina shawl for women',
  'semi pashmina shawls for women',
  'semi pashmina shawl for men',
  'semi pashmina shawl india',
  'best semi pashmina shawl',
  'best semi pashmina shawl in india',
] as const

export const womenKeywords = [
  'pashmina shawl for women',
  'womens shawls',
  'ladies shawl',
  'ladies pashmina shawl',
  'pashmina stole for women',
  'womens scarves',
  'pashmina dupatta',
  'designer shawl for women',
  'winter shawl for women',
] as const

export const menKeywords = [
  'pashmina shawl for men',
  'mens shawl',
  'gents shawl',
  'mens pashmina stole',
  'mens muffler',
  'mens scarf',
  'shawl for men wedding',
  'winter shawl for men',
] as const

export const giftingKeywords = [
  'luxury shawl gifts',
  'pashmina shawl gift',
  'shawl gift for women',
  'premium kashmiri shawl gifts',
  'gift scarves',
  'pashmina gift',
  'luxury gifts india',
  'gift for mother',
  'gift for wife',
  'gift for her',
  'gift for him',
  'anniversary gift',
  'diwali gift',
  'luxury gift box',
  'corporate gifts',
  'corporate gifting india',
] as const

export const weddingKeywords = [
  'bridal shawl',
  'wedding shawl',
  'bridal pashmina',
  'wedding gifts',
  'trousseau shawl',
  'shagun gift',
  'wedding shawl india',
] as const

export const luxuryKeywords = [
  'luxury shawls',
  'luxury pashmina',
  'heirloom shawl',
  'handmade shawl',
  'premium shawls india',
  'luxury indian fashion',
] as const

/** Keyword sets per collection slug. Unlisted slugs fall back to the head terms. */
const collectionKeywordMap: Record<string, readonly string[]> = {
  'womens-shawls': [
    'pashmina shawl for women',
    'kashmiri shawls for women',
    'embroidered shawls for women',
    "luxury women's shawls",
    ...womenKeywords,
  ],
  'womens-pashmina': ['pashmina for women', ...womenKeywords],
  'womens-stoles': ['stoles for women', 'pashmina stole for women', 'ladies stole', 'silk stole'],
  'womens-scarves': ['womens scarves', 'pashmina scarf for women', 'cashmere scarf women'],
  'womens-dupattas': ['pashmina dupatta', 'embroidered dupatta', 'kashmiri dupatta', 'banarasi dupatta'],
  'womens-dresses': ['kashmiri dress', 'ethnic dresses', 'woollen kurti'],
  'mens-shawls': [
    'pashmina shawl for men',
    "men's kashmiri shawls",
    'wool shawls for men',
    "men's embroidered shawls",
    ...menKeywords,
  ],
  'mens-stoles': ['mens stole', 'mens pashmina stole', 'pashmina stole for men'],
  'mens-scarves': [
    'mens embroidered scarf',
    'wool scarf for men',
    'embroidered scarf for men',
    "men's scarf",
    'mens muffler',
  ],
  'mens-accessories': ['mens accessories', 'pocket square', 'pashmina muffler'],
  shawls: ['shawls', 'shawls online', 'cashmere shawl', 'woollen shawl', 'winter shawls', 'kashmiri shawl', 'kashmiri shawls', 'cashmiri shawl'],
  stoles: ['pashmina stoles', 'pashmina stole', 'stoles online', 'lightweight stole', 'woollen stole', 'stols'],
  scarves: [
    'kashmiri scarves',
    'embroidered scarves',
    'wool scarves online',
    'luxury scarves india',
    'pashmina scarf',
  ],
  accessories: ['luxury accessories', 'pashmina accessories'],
  'gift-sets': ['gift sets', 'pashmina gift set', 'shawl and stole set'],
  'new-arrivals': ['new arrivals', 'new pashmina shawls', 'latest shawl designs'],
  'best-sellers': ['best selling shawls', 'popular pashmina shawls', 'best pashmina brand', 'best shawl in india'],
  'heritage-collection': ['heritage shawl', 'heirloom shawl', 'antique shawl design', 'kani shawl', 'sozni shawl', 'jamawar shawl'],
  'fine-wool': ['cashmere', 'cashmere shawl', 'fine wool shawl', 'merino wool shawl', 'woollen shawl', 'handloom wool shawl'],
  'pure-pashmina': [
    'pure pashmina shawl',
    'authentic kashmiri pashmina',
    'pure pashmina shawls online',
    'luxury pashmina shawls',
    'buy pure pashmina online',
  ],
  'semi-pashmina': semiPashminaKeywords,
  'kashmiri-collection': kashmiriKeywords,
  'wedding-collection': weddingKeywords,
  'luxury-collection': luxuryKeywords,
  pashmina: [...pashminaKeywords, ...spellingVariants],
  gifting: giftingKeywords,
  'gifts-for-her': ['gift for her', 'gift for wife', 'gift for mother', 'pashmina gift for her'],
  'gifts-for-him': ['gift for him', 'gift for husband', 'gift for father', 'pashmina gift for men'],
  'wedding-gifts': ['wedding gifts', 'wedding gift ideas', 'shagun gift', ...weddingKeywords],
  'corporate-gifts': ['corporate gifts', 'corporate gifting india', 'client gifts', 'employee gifts', 'diwali corporate gifts'],
  'luxury-gift-boxes': ['luxury gift box', 'gift hamper', 'pashmina gift box'],
}

/** Landing pages are keyed by their own slug, which differs from the collection's. */
const landingKeywordMap: Record<string, readonly string[]> = {
  'pashmina-shawls': [...pashminaKeywords, ...spellingVariants],
  'kashmiri-shawls': kashmiriKeywords,
  // Guides stay informational so the collection URLs keep the commercial head terms.
  'pure-pashmina-shawls': [
    'how to choose pure pashmina',
    'what is pure pashmina',
    'pashmina blend vs pure',
    'how to identify real pashmina',
  ],
  'semi-pashmina-shawls': semiPashminaKeywords,
  'womens-shawls': ['womens shawl buying guide', 'shawl vs stole', 'how to choose a shawl', ...womenKeywords.slice(0, 4)],
  'mens-shawls': ['mens shawl buying guide', 'mens shawl size', 'how to wear a mens shawl', ...menKeywords.slice(0, 4)],
  'pashmina-stoles': ['how to choose a pashmina stole', 'stole vs scarf', 'lightweight pashmina stole', 'stols'],
  'luxury-shawls': [...luxuryKeywords, 'kani shawl', 'sozni shawl'],
  'wedding-gifts': collectionKeywordMap['wedding-gifts'],
  'corporate-gifts': collectionKeywordMap['corporate-gifts'],
}

const blogCategoryKeywordMap: Record<BlogCategorySlug, readonly string[]> = {
  'pashmina-guide': [
    'what is pashmina',
    'what is a pashmina',
    'what is pashmina fabric',
    'pashmina guide',
    'real vs fake pashmina',
    'pashmina vs cashmere',
  ],
  'kashmiri-craft': ['kashmiri craft', 'kani weave', 'sozni embroidery', 'history of kashmiri shawls'],
  'indian-textiles': ['indian textiles', 'handloom india', 'indian weaves'],
  fashion: ['how to style a shawl', 'shawl fashion', 'pashmina outfit ideas'],
  'care-guide': ['how to wash pashmina', 'pashmina care', 'how to store shawls'],
  'gift-guide': ['pashmina gift ideas', 'luxury gift guide', 'wedding gift ideas'],
  'style-guide': ['how to wear a pashmina', 'shawl draping styles', 'stole styling'],
  craftsmanship: ['handwoven shawl', 'artisan made', 'charkha spinning', 'handloom weaving'],
}

const MAX_KEYWORDS = 48

/**
 * Merges groups, lowercases, de-duplicates and caps the list. The brand name is
 * always included so every page reinforces it.
 */
export function mergeKeywords(...groups: ReadonlyArray<readonly string[] | undefined>): string[] {
  const seen = new Set<string>()
  for (const group of [...groups, ['pashmore']]) {
    for (const keyword of group ?? []) {
      const clean = keyword.toLowerCase().replace(/\s+/g, ' ').trim()
      if (clean) seen.add(clean)
    }
  }
  return [...seen].slice(0, MAX_KEYWORDS)
}

/** Site-wide default: the head terms first, then the brand. */
export const siteKeywords = mergeKeywords(
  [
    'best shawl in india',
    'best pashmina shawl in india',
    'best kashmiri shawl in india',
    'pashmina in kashmiri shawl',
    'pashmina kashmiri shawl',
    'pashmina shawl in india',
    'pashmina in kashmir',
  ],
  semiPashminaKeywords,
  [
    'kashmiri shawl',
    'kashmiri shawls',
    'kashmiri shawls online',
    'cashmiri shawl',
    'cashmiri shawls',
    'kashmiri pashmina shawl',
    'kashmiri shawls for women',
    'kashmiri shawls for men',
  ],
  [
    'pashmina',
    'semi pashmina',
    'pashmina shawl',
    'semi pashmina shawl',
    'kashmiri shawls online',
    'buy pashmina shawl online',
    'pure pashmina shawl',
    'pashmina shawl for women',
    'pashmina shawl for men',
  ],
  brandKeywords.slice(0, 4),
)

/** Topics the business is an authority on — feeds Organization `knowsAbout`. */
export const knowsAbout = [
  'Pashmina',
  'Semi pashmina',
  'Pashmina shawls',
  'Kashmiri shawls',
  'Kani weaving',
  'Sozni embroidery',
  'Jamawar',
  'Cashmere',
  'Handloom textiles',
] as const

export function collectionKeywords(slug: string): string[] {
  return mergeKeywords(collectionKeywordMap[slug] ?? pashminaKeywords.slice(0, 8), brandKeywords.slice(0, 2))
}

export function landingKeywords(slug: string): string[] {
  return mergeKeywords(landingKeywordMap[slug] ?? pashminaKeywords.slice(0, 8), brandKeywords.slice(0, 2))
}

export function blogKeywords(post: Pick<BlogPost, 'title' | 'category'>): string[] {
  return mergeKeywords([post.title], blogCategoryKeywordMap[post.category], ['pashmina', 'kashmiri shawl'])
}

export function blogCategoryKeywords(slug: BlogCategorySlug): string[] {
  return mergeKeywords(blogCategoryKeywordMap[slug], ['pashmina', 'kashmiri shawl'])
}

/** Product keywords are derived from its attributes, so new products need no upkeep. */
export function productKeywords(product: Product): string[] {
  const name = product.name.toLowerCase()
  const material = product.material.toLowerCase()
  const pattern = product.pattern.toLowerCase()
  const type =
    ['shawl', 'stole', 'scarf', 'dupatta', 'wrap', 'muffler'].find((word) => name.includes(word)) ??
    'shawl'

  const namedForMen = /\bmen'?s\b|\bfor men\b|\bgents\b/.test(name)
  const namedForWomen = /\bwomen'?s\b|\bfor women\b|\bladies\b/.test(name)
  const audience = namedForMen
    ? [`${type} for men`, `mens ${type}`]
    : namedForWomen
      ? [`${type} for women`, `ladies ${type}`]
      : product.gender === 'women'
        ? [`${type} for women`, `ladies ${type}`]
        : product.gender === 'men'
          ? [`${type} for men`, `mens ${type}`]
          : [`unisex ${type}`]

  const manner = craftManner(product)
  const color = product.colors[0]?.name.toLowerCase() ?? ''

  return mergeKeywords(
    [name, `${material} ${type}`, pattern && pattern !== 'solid' ? `${pattern} ${type}` : '', `${color} ${type}`],
    audience,
    isPashminaFamily(product) ? [`pashmina ${type}`, 'kashmiri pashmina'] : [],
    isPurePashmina(product) ? ['pure pashmina', `pure pashmina ${type}`] : [],
    material.includes('semi') ? [`semi pashmina ${type}`, ...semiPashminaKeywords] : [],
    isPashminaFamily(product) || /kashmir/i.test(`${name} ${material}`)
      ? ['kashmiri shawl', 'cashmiri shawl']
      : [],
    material.includes('cashmere') ? ['cashmere', `cashmere ${type}`] : [],
    type === 'stole' ? ['stols'] : [],
    pattern.includes('kani') ? ['kani shawl'] : [],
    pattern && pattern !== 'solid' ? [`kashmiri ${pattern}`] : [],
    manner === 'handwoven' ? ['handwoven in kashmir'] : [],
    manner === 'handcrafted' ? ['handcrafted'] : [],
    [`buy ${type} online`, `kashmiri ${type}`, 'pashmore'],
  )
}
