import { describe, expect, it } from 'vitest'

import { mergeJournalPosts } from '@/lib/journal'
import type { BlogPost } from '@/types'

function post(slug: string, title = slug): BlogPost {
  return {
    slug,
    title,
    excerpt: title,
    category: 'pashmina-guide',
    author: 'Pashmore Editorial',
    publishedAt: '2026-01-01',
    readingMinutes: 4,
    cover: { url: `/images/blog/${slug}.png`, alt: title, width: 1200, height: 750 },
    blocks: [{ type: 'paragraph', text: title }],
  }
}

describe('journal merge', () => {
  const builtin = [post('what-is-pashmina', 'Built in'), post('older', 'Older')]

  it('keeps the built-in articles when the admin has not published any', () => {
    expect(mergeJournalPosts(builtin, []).map((entry) => entry.slug)).toEqual([
      'what-is-pashmina',
      'older',
    ])
  })

  it('lets a published article replace the built-in one with the same address and adds new ones', () => {
    const published = [
      post('what-is-pashmina', 'From the admin'),
      { ...post('a-new-guide', 'New'), publishedAt: '2026-06-01' },
    ]
    const merged = mergeJournalPosts(builtin, published)
    expect(merged.map((entry) => entry.title)).toEqual(['New', 'From the admin', 'Older'])
  })
})