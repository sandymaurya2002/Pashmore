import { cache } from 'react'

import { blogCategoryBySlug, getAllPosts } from '@/data/blog'
import { mergeJournalPosts } from '@/lib/journal'
import { resolveMediaUrl } from '@/lib/media'
import { asArray, asNumber, asOptionalString, asRecord, asString, asStringArray } from '@/lib/normalize/primitives'
import type { BlogBlock, BlogCategorySlug, BlogPost, ProductFaq } from '@/types'
import { failSoft } from '@/server/fail-soft'
import { workerFetch } from '@/server/worker'

/**
 * Craftsmanship and the journal, edited in the admin. Cached with the rest of
 * the CMS. A failure keeps the copy and articles shipped with the website.
 */

const CONTENT_CACHE = { revalidate: 300, tags: ['content'] }

export interface CraftStageContent {
  step: string
  heading: string
  duration: string
  body: string
  imageUrl: string | null
  imageAlt: string | null
}

export interface CraftsmanshipContent {
  eyebrow: string | null
  heading: string | null
  intro: string | null
  stages: CraftStageContent[]
}

function normalizeBlock(input: unknown): BlogBlock | null {
  const raw = asRecord(input)
  const type = asString(raw.type)
  if (type === 'paragraph' || type === 'heading' || type === 'subheading') {
    const text = asString(raw.text).trim()
    return text ? { type, text } : null
  }
  if (type === 'list') {
    const items = asArray(raw.items).map((item) => asString(item).trim()).filter(Boolean)
    return items.length ? { type, items } : null
  }
  if (type === 'quote') {
    const text = asString(raw.text).trim()
    if (!text) return null
    const attribution = asOptionalString(raw.attribution)?.trim()
    return attribution ? { type, text, attribution } : { type, text }
  }
  if (type === 'image') {
    const url = resolveMediaUrl(asOptionalString(raw.url))
    const alt = asString(raw.alt).trim()
    if (!url || !alt) return null
    const caption = asOptionalString(raw.caption)?.trim()
    return caption ? { type, url, alt, caption } : { type, url, alt }
  }
  if (type === 'productLink' || type === 'collectionLink') {
    const slug = asString(raw.slug).trim()
    const label = asString(raw.label).trim()
    return slug && label ? { type, slug, label } : null
  }
  return null
}

function normalizePost(input: unknown): BlogPost | null {
  const raw = asRecord(input)
  const slug = asString(raw.slug).trim()
  const title = asString(raw.title).trim()
  const category = asString(raw.category).trim()
  if (!slug || !title || !blogCategoryBySlug.has(category)) return null
  const cover = asRecord(raw.cover)
  const url = resolveMediaUrl(asOptionalString(cover.url))
  if (!url) return null
  const blocks = asArray(raw.blocks).map(normalizeBlock).filter((block): block is BlogBlock => Boolean(block))
  if (!blocks.length) return null
  const faqs = asArray(raw.faqs)
    .map((entry) => {
      const faq = asRecord(entry)
      return { question: asString(faq.question).trim(), answer: asString(faq.answer).trim() }
    })
    .filter((faq): faq is ProductFaq => Boolean(faq.question && faq.answer))
  const publishedAt = asString(raw.publishedAt).trim()
  return {
    slug,
    title,
    excerpt: asString(raw.excerpt).trim() || title,
    category: category as BlogCategorySlug,
    author: asString(raw.author).trim() || 'Pashmore Editorial',
    publishedAt: publishedAt || new Date(0).toISOString(),
    updatedAt: asOptionalString(raw.updatedAt),
    readingMinutes: Math.max(1, asNumber(raw.readingMinutes, 5)),
    cover: { url, alt: asString(cover.alt).trim() || title, width: 1200, height: 750 },
    blocks,
    ...(faqs.length ? { faqs } : {}),
    ...(asStringArray(raw.relatedProductSlugs).length
      ? { relatedProductSlugs: asStringArray(raw.relatedProductSlugs) }
      : {}),
    ...(asStringArray(raw.relatedCollectionSlugs).length
      ? { relatedCollectionSlugs: asStringArray(raw.relatedCollectionSlugs) }
      : {}),
    ...(asOptionalString(raw.seoTitle) ? { seoTitle: asOptionalString(raw.seoTitle) } : {}),
    ...(asOptionalString(raw.metaDescription) ? { metaDescription: asOptionalString(raw.metaDescription) } : {}),
  }
}

async function loadPosts(): Promise<BlogPost[]> {
  const { data } = await workerFetch<unknown>('/content/posts', { cache: CONTENT_CACHE })
  return asArray(data).map(normalizePost).filter((post): post is BlogPost => Boolean(post))
}

async function loadCraftsmanship(): Promise<CraftsmanshipContent | null> {
  const { data } = await workerFetch<unknown>('/content/craftsmanship', { cache: CONTENT_CACHE })
  const raw = asRecord(data)
  const stages = asArray(raw.stages)
    .map((entry) => {
      const stage = asRecord(entry)
      const heading = asString(stage.heading).trim()
      if (!heading) return null
      return {
        step: asString(stage.step).trim(),
        heading,
        duration: asString(stage.duration).trim(),
        body: asString(stage.body).trim(),
        imageUrl: resolveMediaUrl(asOptionalString(stage.imageUrl)),
        imageAlt: asOptionalString(stage.imageAlt) ?? null,
      }
    })
    .filter((stage): stage is CraftStageContent => Boolean(stage))
  if (!stages.length && !asOptionalString(raw.heading)) return null
  return {
    eyebrow: asOptionalString(raw.eyebrow) ?? null,
    heading: asOptionalString(raw.heading) ?? null,
    intro: asOptionalString(raw.intro) ?? null,
    stages,
  }
}

export const getJournalPosts = cache(async (): Promise<BlogPost[]> => {
  const published = await failSoft(loadPosts(), [], 'content/posts')
  return mergeJournalPosts(getAllPosts(), published)
})

export async function getJournalPost(slug: string): Promise<BlogPost | null> {
  const posts = await getJournalPosts()
  return posts.find((post) => post.slug === slug) ?? null
}

export async function getJournalByCategory(category: string): Promise<BlogPost[]> {
  const posts = await getJournalPosts()
  return posts.filter((post) => post.category === category)
}

export async function getRelatedJournalPosts(post: BlogPost, limit = 3): Promise<BlogPost[]> {
  const posts = await getJournalPosts()
  const same = posts.filter((entry) => entry.slug !== post.slug && entry.category === post.category)
  const rest = posts.filter((entry) => entry.slug !== post.slug && entry.category !== post.category)
  return [...same, ...rest].slice(0, limit)
}

export const getCraftsmanship = cache(() =>
  failSoft(loadCraftsmanship(), null, 'content/craftsmanship'),
)
