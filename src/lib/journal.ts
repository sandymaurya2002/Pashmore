import type { BlogPost } from '@/types'

function byDate(a: BlogPost, b: BlogPost): number {
  return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
}

/**
 * Published admin articles overlay the built-in journal by address.
 * An empty or missing admin list leaves the built-in articles in place.
 */
export function mergeJournalPosts(builtin: BlogPost[], published: BlogPost[]): BlogPost[] {
  const bySlug = new Map(builtin.map((post) => [post.slug, post]))
  for (const post of published) bySlug.set(post.slug, post)
  return [...bySlug.values()].sort(byDate)
}
