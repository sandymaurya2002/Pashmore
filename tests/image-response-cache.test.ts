import { describe, expect, it, vi } from 'vitest'

import {
  IMAGE_CACHE_SECONDS,
  cacheableImageResponse,
  cachedImageResponse,
  imageCacheKey,
  negotiatedFormat,
} from '../cloudflare/image-response-cache.mjs'
import { patchWorkerSource } from '../scripts/cache-optimized-images.mjs'

describe('optimised image cache', () => {
  it('negotiates the same format order the image handler uses', () => {
    expect(negotiatedFormat('image/avif,image/webp')).toBe('avif')
    expect(negotiatedFormat('image/webp')).toBe('webp')
    expect(negotiatedFormat('image/jpeg')).toBe('identity')
  })

  it('keeps each format in its own cache entry', () => {
    const url = new URL('https://shop.test/_next/image?url=%2Fshawl.jpg&w=640&q=75')
    expect(imageCacheKey(url, 'image/avif').url).toContain('__fmt=avif')
    expect(imageCacheKey(url, 'image/webp').url).not.toBe(imageCacheKey(url, 'image/avif').url)
    expect(url.searchParams.has('__fmt')).toBe(false)
  })

  it('marks a successful transform cacheable for the configured image TTL', () => {
    const stored = cacheableImageResponse(new Response('pixels', { status: 200, headers: { Vary: 'Accept' } }))
    expect(stored?.headers.get('Cache-Control')).toBe(`public, max-age=${IMAGE_CACHE_SECONDS}, immutable`)
    expect(stored?.headers.get('Vary')).toBe('Accept')
  })

  it('does not cache a failed transform', () => {
    expect(cacheableImageResponse(new Response('nope', { status: 400 }))).toBeNull()
  })

  it('returns a cached image without running the transform again', async () => {
    const url = new URL('https://shop.test/_next/image?url=%2Fshawl.jpg&w=640&q=75')
    const request = new Request(url)
    const store = new Map<string, Response>()
    const cache = {
      async match(key: Request) {
        return store.get(key.url)?.clone()
      },
      async put(key: Request, response: Response) {
        store.set(key.url, response.clone())
      },
    }
    const load = vi.fn(async () => new Response('pixels', { status: 200 }))
    const ctx = { waitUntil: (promise: Promise<unknown>) => promise }

    const first = await cachedImageResponse(request, url, ctx, load, cache)
    expect(await first.text()).toBe('pixels')
    expect(first.headers.get('Cache-Control')).toContain('immutable')
    await vi.waitFor(() => expect(store.size).toBe(1))

    const second = await cachedImageResponse(request, url, ctx, load, cache)
    expect(await second.text()).toBe('pixels')
    expect(load).toHaveBeenCalledTimes(1)
  })
})

describe('OpenNext image cache patch', () => {
  const worker = `
import { handleCdnCgiImageRequest, handleImageRequest, isCdnCgiImageRequest } from "./cloudflare/images.js";
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/_next/image") {
      return await handleImageRequest(url, request.headers, env);
    }
  },
};
`

  it('wraps the image handler and leaves the rest of the worker alone', () => {
    const patched = patchWorkerSource(worker)
    expect(patched).toContain('import { cachedImageResponse } from "./cloudflare/image-response-cache.js";')
    expect(patched).toContain(
      'return await cachedImageResponse(request, url, ctx, () => handleImageRequest(url, request.headers, env));',
    )
    expect(patched).not.toContain('return await handleImageRequest(url, request.headers, env);')
    expect(patchWorkerSource(patched)).toBe(patched)
  })
})
