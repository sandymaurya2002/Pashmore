/**
 * One primary keyword per commercial URL.
 *
 * Titles and descriptions here are the code defaults. An SEO override saved in
 * the admin still replaces them. Visible catalogue copy is left in place when
 * the collection already has long-form text; `supporting` is used only then
 * as a fallback.
 */

export interface CollectionSeo {
  primary: string
  secondary: readonly string[]
  title: string
  description: string
  supporting?: readonly string[]
  /** Collection slugs to add when the catalogue did not already link them. */
  relatedSlugs?: readonly string[]
  reading?: readonly { label: string; href: string }[]
}

export const homepageSeo = {
  primary: 'pashmina shawls online',
  secondary: [
    'semi pashmina shawl',
    'kashmiri shawls online',
    'pure pashmina shawl',
    'buy pashmina shawl online',
  ],
  title: 'Pashmina & Semi Pashmina Shawls Online | PASHMORE',
  description:
    'Shop pure Pashmina, Semi Pashmina, Kashmiri shawls, premium scarves and stoles at PASHMORE. Discover timeless elegance and luxury online in India.',
  h1: 'Luxury Pashmina & Semi Pashmina Shawls',
} as const

export const collectionSeoMap = {
  'pure-pashmina': {
    primary: 'pure pashmina shawl',
    secondary: [
      'authentic kashmiri pashmina',
      'pure pashmina shawls online',
      'luxury pashmina shawls',
      'buy pure pashmina online',
    ],
    title: 'Pure Pashmina Shawls Online | Kashmiri Pashmina | Pashmore',
    description:
      'Shop pure pashmina shawls online at Pashmore. Authentic Kashmiri pashmina and luxury pashmina shawls you can buy online, dispatched from Srinagar.',
    relatedSlugs: ['womens-shawls', 'mens-shawls'],
    reading: [
      { label: 'What is Pashmina?', href: '/blog/what-is-pashmina' },
      { label: 'How to choose pure Pashmina', href: '/pure-pashmina-shawls' },
      { label: 'Semi Pashmina shawls', href: '/semi-pashmina-shawls' },
    ],
  },
  'womens-shawls': {
    primary: 'pashmina shawl for women',
    secondary: [
      'kashmiri shawls for women',
      'embroidered shawls for women',
      "luxury women's shawls",
    ],
    title: 'Pashmina Shawls for Women | Kashmiri Shawls | Pashmore',
    description:
      'Shop pashmina shawls for women and Kashmiri shawls, from embroidered occasion pieces to semi pashmina and wool. Sent across India from Srinagar.',
    relatedSlugs: ['stoles', 'scarves', 'gifting'],
    reading: [
      { label: 'Women’s shawl buying guide', href: '/womens-shawls' },
      { label: 'What is Pashmina?', href: '/blog/what-is-pashmina' },
      { label: 'Shawl gifts', href: '/collections/gifting' },
    ],
  },
  'mens-shawls': {
    primary: 'pashmina shawl for men',
    secondary: ["men's kashmiri shawls", 'wool shawls for men', "men's embroidered shawls"],
    title: 'Pashmina Shawls for Men | Kashmiri Wool Shawls | Pashmore',
    description:
      'Shop pashmina shawls for men and Kashmiri wool shawls cut for the shoulder. Plain and embroidered pieces, dispatched across India from Srinagar.',
    relatedSlugs: ['mens-scarves', 'stoles'],
    reading: [
      { label: 'Men’s shawl buying guide', href: '/mens-shawls' },
      { label: 'Men’s scarves', href: '/collections/mens-scarves' },
      { label: 'Gifts for him', href: '/collections/gifts-for-him' },
    ],
  },
  'mens-scarves': {
    primary: 'mens embroidered scarf',
    secondary: ['wool scarf for men', 'embroidered scarf for men', "men's scarf"],
    title: "Men's Embroidered Scarves | Wool Scarves | Pashmore",
    description:
      'Men’s embroidered scarves and plain wool scarves for coats and formal wear. Shop the men’s scarf edit online, dispatched from Srinagar.',
    supporting: [
      'A men’s scarf here is cut to sit with a bandhgala, a kurta or a coat. Some pieces are plain wool or cashmere; others carry embroidery or a heritage pattern. The product page names the material and the craft, so the scarf you open is the one you read about.',
    ],
    relatedSlugs: ['mens-shawls', 'scarves', 'gifting'],
    reading: [
      { label: 'All Kashmiri scarves', href: '/collections/scarves' },
      { label: 'Men’s shawls', href: '/collections/mens-shawls' },
    ],
  },
  scarves: {
    primary: 'kashmiri scarves',
    secondary: ['embroidered scarves', 'wool scarves online', 'luxury scarves india'],
    title: 'Kashmiri Scarves | Wool & Embroidered Scarves | Pashmore',
    description:
      'Shop Kashmiri scarves online — embroidered scarves, wool scarves and luxury scarves in India for women and men, sent from Srinagar.',
    supporting: [
      'Scarves are the narrowest piece we make: easy under a coat, easy to give, and made in wool, cashmere and pashmina. Embroidered scarves sit beside plain ones. Pashmina stoles, cut a little wider, are in their own collection if you want more drape.',
    ],
    relatedSlugs: ['stoles', 'womens-scarves', 'mens-scarves', 'gifting'],
    reading: [
      { label: 'Pashmina stoles', href: '/collections/stoles' },
      { label: 'Semi Pashmina', href: '/semi-pashmina-shawls' },
      { label: 'Gift scarves and shawls', href: '/collections/gifting' },
    ],
  },
  stoles: {
    primary: 'pashmina stoles',
    secondary: ['pashmina stole', 'lightweight stole', 'stoles online'],
    title: 'Pashmina Stoles | Lightweight Stoles Online | Pashmore',
    description:
      'Shop pashmina stoles online at Pashmore. Lightweight stoles in pashmina, cashmere and wool, cut to hang rather than wrap, delivered across India.',
    supporting: [
      'A stole is narrower than a shawl and wider than a scarf, so it layers under a coat without the ceremony of a full wrap. This collection gathers pashmina stoles and wool stoles for women and men.',
    ],
    relatedSlugs: ['scarves', 'womens-stoles', 'mens-stoles'],
    reading: [
      { label: 'How to choose a stole', href: '/pashmina-stoles' },
      { label: 'Kashmiri scarves', href: '/collections/scarves' },
    ],
  },
  gifting: {
    primary: 'luxury shawl gifts',
    secondary: [
      'pashmina shawl gift',
      'shawl gift for women',
      'premium kashmiri shawl gifts',
      'gift scarves',
    ],
    title: 'Luxury Shawl Gifts | Pashmina Shawl Gift | Pashmore',
    description:
      'Luxury shawl gifts and premium Kashmiri shawl gifts, boxed in Srinagar. A pashmina shawl gift or gift scarf for women and men, ready to give.',
    supporting: [
      'The pieces in this edit are chosen to be given: a pashmina shawl gift, a shawl gift for women, wool shawls for men, and gift scarves that pack flat. Each order can travel in Pashmore’s hand-bound box, with a message card.',
    ],
    relatedSlugs: ['gifts-for-her', 'scarves', 'womens-shawls'],
    reading: [
      { label: 'Wedding shawl gifts', href: '/blog/best-shawls-for-wedding-gifting' },
      { label: 'Gifts for her', href: '/collections/gifts-for-her' },
      { label: 'Kashmiri scarves', href: '/collections/scarves' },
    ],
  },
} as const satisfies Record<string, CollectionSeo>

export type MappedCollectionSlug = keyof typeof collectionSeoMap

export function collectionSeo(slug: string): CollectionSeo | undefined {
  return collectionSeoMap[slug as MappedCollectionSlug]
}
