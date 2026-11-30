/**
 * Colo cache for server-rendered collection pages.
 *
 * Every page is `force-dynamic` because prices follow the shopper's currency,
 * so OpenNext renders each request from scratch (~85 ms CPU). A collection
 * page renders the same HTML for every signed-out shopper in a currency, so
 * the plain document is stored for PAGE_CACHE_SECONDS, keyed by URL, currency
 * and build. A new deploy never serves HTML that points at old chunks.
 *
 * The Cache API is per data centre and cannot be purged from /api/revalidate,
 * so admin edits reach these pages up to PAGE_CACHE_SECONDS late.
 */

export const PAGE_CACHE_SECONDS = 60

/** `/collections` and `/collections/<slug>`. */
const CACHED_PATH = /^\/collections(?:\/[^/]+)?\/?$/

/** Signed-in shoppers and draft previews always render. Mirrors src/server/session.ts. */
const BYPASS_COOKIES = ['pm_session', 'pm_refresh', '__prerender_bypass']

/** Client navigations, prefetches and Server Actions return RSC payloads, not the document. */
const RSC_HEADERS = ['rsc', 'next-router-prefetch', 'next-router-state-tree', 'next-router-segment-prefetch', 'next-action']

/** What Next sends for a `force-dynamic` page. Browsers must keep revalidating. */
const BROWSER_CACHE_CONTROL = 'private, no-cache, no-store, max-age=0, must-revalidate'

/* Keep in step with src/lib/region.ts and src/server/region.ts. */
const REGION_COOKIE = 'pm_country'
const GEO_COOKIE = 'pm_geo'
const GEO_HEADERS = ['x-vercel-ip-country', 'cf-ipcountry', 'cloudfront-viewer-country', 'x-country-code']
const NOT_A_COUNTRY = new Set(['XX', 'T1'])

function normalizeCountry(value) {
  const code = value?.trim().toUpperCase()
  return code && /^[A-Z]{2}$/.test(code) && !NOT_A_COUNTRY.has(code) ? code : null
}

function readCookies(header) {
  const cookies = new Map()
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (!key) continue
    try {
      cookies.set(key, decodeURIComponent(rest.join('=')))
    } catch {
      cookies.set(key, rest.join('='))
    }
  }
  return cookies
}

function edgeCountry(request) {
  const values = GEO_HEADERS.map((name) => request.headers.get(name))
  // OpenNext overwrites x-vercel-ip-country with request.cf.country before Next renders.
  if (request.cf?.country != null) values[0] = String(request.cf.country)
  for (const value of values) {
    const country = normalizeCountry(value)
    if (country) return country
  }
  return null
}

/** The currency the page is priced in: chosen region, then edge geolocation, then the remembered country. */
export function pageCurrency(request) {
  const cookies = readCookies(request.headers.get('cookie'))
  const country =
    normalizeCountry(cookies.get(REGION_COOKIE)) ?? edgeCountry(request) ?? normalizeCountry(cookies.get(GEO_COOKIE))
  return !country || country === 'IN' ? 'INR' : 'USD'
}

export function isCacheablePageRequest(request) {
  if (request.method !== 'GET') return false
  const url = new URL(request.url)
  if (!CACHED_PATH.test(url.pathname) || url.searchParams.has('_rsc')) return false
  if (RSC_HEADERS.some((name) => request.headers.has(name))) return false
  const cookies = readCookies(request.headers.get('cookie'))
  return !BYPASS_COOKIES.some((name) => cookies.has(name))
}

export function pageCacheKey(request, buildId) {
  const url = new URL(request.url)
  url.searchParams.set('__currency', pageCurrency(request))
  url.searchParams.set('__build', buildId)
  return new Request(url.toString(), { method: 'GET' })
}

/**
 * A streamed page whose Suspense boundary failed on the server still answers
 * 200. React marks the boundary with a digest; such a page is never stored.
 */
export function renderFailed(html) {
  return html.includes('data-dgst="') || html.includes('$RX("')
}

function isStorable(response) {
  if (response.status !== 200 || !response.body) return false
  return (response.headers.get('content-type') ?? '').includes('text/html')
}

function withCacheHeaders(response, status) {
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', BROWSER_CACHE_CONTROL)
  headers.set('X-Page-Cache', status)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

async function remember(cache, key, response) {
  const html = await response.text()
  if (renderFailed(html)) return
  const headers = new Headers(response.headers)
  for (const name of ['set-cookie', 'vary', 'content-length', 'x-page-cache']) headers.delete(name)
  headers.set('Cache-Control', `public, max-age=${PAGE_CACHE_SECONDS}`)
  await cache.put(key, new Response(html, { status: response.status, statusText: response.statusText, headers }))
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
 * @param {Request} request The visitor's request, before middleware.
 * @param {{ waitUntil?: (promise: Promise<unknown>) => void } | undefined} ctx
 * @param {() => Promise<Response>} render
 * @param {string} buildId
 * @param {{ match: Function, put: Function } | null | undefined} cacheStore Test double. Omit to use `caches.default`.
 */
export async function cachedPageResponse(request, ctx, render, buildId, cacheStore) {
  if (!isCacheablePageRequest(request)) return render()

  const cache = cacheStore === undefined ? defaultCache() : cacheStore
  if (!cache) return render()
  const key = pageCacheKey(request, buildId)

  try {
    const hit = await cache.match(key)
    if (hit) return withCacheHeaders(hit, 'HIT')
  } catch {
    // A cache read must never fail the page. Fall through and render.
  }

  const response = await render()
  if (!isStorable(response)) return response

  const write = remember(cache, key, response.clone()).catch(() => {})
  try {
    ctx?.waitUntil?.(write)
  } catch {
    // No waitUntil: the write still runs, but must not block the page.
  }
  const served = new Response(response.body, response)
  served.headers.set('X-Page-Cache', 'MISS')
  return served
}
