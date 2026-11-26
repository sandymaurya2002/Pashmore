/**
 * Cache for OpenNext `/_next/image` responses.
 *
 * The Images binding decodes and re-encodes on every call, and OpenNext only
 * sets Cache-Control when the source file is immutable — product images are
 * not, so every view paid the full transform. A hit returns the bytes already
 * stored for this URL, width, quality and negotiated format.
 *
 * The cache key is not the browser URL: `__fmt` records the format chosen from
 * Accept so an AVIF response is never served to a client that cannot use it.
 */

export const IMAGE_CACHE_SECONDS = 60 * 60 * 24 * 30

export function negotiatedFormat(accept) {
  const header = (accept ?? '').toLowerCase()
  if (header.includes('image/avif')) return 'avif'
  if (header.includes('image/webp')) return 'webp'
  return 'identity'
}

export function imageCacheKey(url, accept) {
  const cacheUrl = new URL(url.toString())
  cacheUrl.searchParams.set('__fmt', negotiatedFormat(accept))
  return new Request(cacheUrl.toString(), { method: 'GET' })
}

/** A successful image response browsers and the Cache API are allowed to store. */
export function cacheableImageResponse(response) {
  if (!response?.ok || !response.body) return null
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', `public, max-age=${IMAGE_CACHE_SECONDS}, immutable`)
  const vary = headers.get('Vary')
  if (!vary) headers.set('Vary', 'Accept')
  else if (!vary.toLowerCase().split(',').some((part) => part.trim() === 'accept')) {
    headers.set('Vary', `${vary}, Accept`)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function defaultCache() {
  try {
    const cache = globalThis.caches?.default
    if (!cache || typeof cache.match !== 'function' || typeof cache.put !== 'function') return null
    return cache
  } catch {
    return null
  }
}

/**
 * @param {Request} request
 * @param {URL} url
 * @param {{ waitUntil?: (promise: Promise<unknown>) => void } | undefined} ctx
 * @param {() => Promise<Response>} load
 * @param {{ match: Function, put: Function } | null | undefined} cacheStore Test double. Omit to use `caches.default`.
 */
export async function cachedImageResponse(request, url, ctx, load, cacheStore) {
  if (request.method !== 'GET') return load()

  const cache = cacheStore === undefined ? defaultCache() : cacheStore
  const cacheKey = imageCacheKey(url, request.headers.get('accept'))

  if (cache) {
    try {
      const hit = await cache.match(cacheKey)
      if (hit) return hit
    } catch {
      // A cache read must never fail the image. Fall through and optimize.
    }
  }

  const response = await load()
  const stored = cacheableImageResponse(response)
  if (!stored || !cache) return stored ?? response

  const write = cache.put(cacheKey, stored.clone()).catch(() => {})
  try {
    ctx?.waitUntil?.(write)
  } catch {
    // No waitUntil (or it rejected): the write still runs, but don't block the response.
  }
  return stored
}
