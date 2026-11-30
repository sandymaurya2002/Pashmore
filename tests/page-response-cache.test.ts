import { describe, expect, it, vi } from 'vitest'

import {
  PAGE_CACHE_SECONDS,
  cachedPageResponse,
  isCacheablePageRequest,
  pageCacheKey,
  pageCurrency,
  renderFailed,
} from '../cloudflare/page-response-cache.mjs'
import { patchWorkerSource } from '../scripts/cache-rendered-pages.mjs'
import { resolveRegion } from '@/server/region'

const BUILD = 'build-1'

function page(path: string, headers: Record<string, string> = {}, method = 'GET') {
  return new Request(`https://shop.test${path}`, { method, headers })
}

function html(body = '<html>gifting</html>', headers: Record<string, string> = {}) {
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...headers },
  })
}

function memoryCache() {
  const store = new Map<string, Response>()
  return {
    store,
    async match(key: Request) {
      return store.get(key.url)?.clone()
    },
    async put(key: Request, response: Response) {
      store.set(key.url, response.clone())
    },
  }
}

const ctx = { waitUntil: (promise: Promise<unknown>) => promise }

describe('page cache eligibility', () => {
  it('caches collection documents only', () => {
    expect(isCacheablePageRequest(page('/collections'))).toBe(true)
    expect(isCacheablePageRequest(page('/collections/gifting?sort=price-asc'))).toBe(true)
    expect(isCacheablePageRequest(page('/products/kani-shawl'))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting/extra'))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', {}, 'HEAD'))).toBe(false)
  })

  it('always renders RSC navigations, prefetches and Server Actions', () => {
    expect(isCacheablePageRequest(page('/collections/gifting?_rsc=1a2b'))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', { RSC: '1' }))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', { 'Next-Router-Prefetch': '1' }))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', { 'Next-Action': 'abc' }))).toBe(false)
  })

  it('always renders for signed-in shoppers', () => {
    expect(isCacheablePageRequest(page('/collections/gifting', { Cookie: 'pm_session=token' }))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', { Cookie: 'a=1; pm_refresh=token' }))).toBe(false)
    expect(isCacheablePageRequest(page('/collections/gifting', { Cookie: 'pm_geo=GB' }))).toBe(true)
  })
})

describe('page cache currency', () => {
  const cases: Array<{ headers: Record<string, string>; cf?: { country: string } }> = [
    { headers: {} },
    { headers: { 'cf-ipcountry': 'IN' }, cf: { country: 'IN' } },
    { headers: { 'cf-ipcountry': 'GB' }, cf: { country: 'GB' } },
    { headers: { 'cf-ipcountry': 'GB' }, cf: { country: 'IN' } },
    { headers: { 'x-vercel-ip-country': 'US' }, cf: { country: 'IN' } },
    { headers: { 'x-vercel-ip-country': 'US' } },
    { headers: { 'cf-ipcountry': 'XX' }, cf: { country: 'XX' } },
    { headers: { 'cf-ipcountry': 'XX', Cookie: 'pm_geo=US' }, cf: { country: 'XX' } },
    { headers: { 'cf-ipcountry': 'IN', Cookie: 'pm_country=US' }, cf: { country: 'IN' } },
    { headers: { 'cf-ipcountry': 'US', Cookie: 'pm_country=IN' }, cf: { country: 'US' } },
    { headers: { Cookie: 'pm_geo=IN' } },
    { headers: { Cookie: 'pm_country=xx; pm_geo=DE' } },
  ]

  it.each(cases)('prices in the same currency as the page render (%o)', ({ headers, cf }) => {
    // What Next sees: OpenNext copies request.cf.country into x-vercel-ip-country.
    const rendered = new Headers(headers)
    if (cf) rendered.set('x-vercel-ip-country', cf.country)
    const cookies = new Map<string, string>()
    for (const part of (headers.Cookie ?? '').split(';')) {
      const [key, value = ''] = part.trim().split('=')
      if (key) cookies.set(key, value)
    }
    const expected = resolveRegion(cookies.get('pm_country'), rendered, cookies.get('pm_geo')).currency
    expect(pageCurrency({ headers: new Headers(headers), cf })).toBe(expected)
  })

  it('keeps each currency and build in its own entry', () => {
    const inr = pageCacheKey(page('/collections/gifting', { 'cf-ipcountry': 'IN' }), BUILD).url
    const usd = pageCacheKey(page('/collections/gifting', { 'cf-ipcountry': 'GB' }), BUILD).url
    const next = pageCacheKey(page('/collections/gifting', { 'cf-ipcountry': 'IN' }), 'build-2').url
    expect(inr).toContain('__currency=INR')
    expect(usd).toContain('__currency=USD')
    expect(new Set([inr, usd, next]).size).toBe(3)
  })
})

describe('cached collection pages', () => {
  it('serves the second visit without rendering again', async () => {
    const cache = memoryCache()
    const render = vi.fn(async () => html('<html>gifting</html>', { 'Set-Cookie': 'pm_geo=GB; Path=/' }))
    const request = () => page('/collections/gifting', { 'cf-ipcountry': 'GB' })

    const first = await cachedPageResponse(request(), ctx, render, BUILD, cache)
    expect(first.headers.get('X-Page-Cache')).toBe('MISS')
    expect(first.headers.get('Set-Cookie')).toContain('pm_geo=GB')
    expect(await first.text()).toBe('<html>gifting</html>')
    await vi.waitFor(() => expect(cache.store.size).toBe(1))

    const stored = [...cache.store.values()][0]!
    expect(stored.headers.get('Set-Cookie')).toBeNull()
    expect(stored.headers.get('Cache-Control')).toBe(`public, max-age=${PAGE_CACHE_SECONDS}`)

    const second = await cachedPageResponse(request(), ctx, render, BUILD, cache)
    expect(second.headers.get('X-Page-Cache')).toBe('HIT')
    expect(second.headers.get('Cache-Control')).toContain('no-store')
    expect(await second.text()).toBe('<html>gifting</html>')
    expect(render).toHaveBeenCalledTimes(1)
  })

  it('does not store error, non-HTML or failed-stream responses', async () => {
    const cache = memoryCache()
    const responses = [
      new Response('missing', { status: 404, headers: { 'Content-Type': 'text/html' } }),
      new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }),
      html('<html><!--$!--><template data-dgst="123"></template></html>'),
      html('<html><script>$RX("B:0","456")</script></html>'),
    ]
    for (const response of responses) {
      await cachedPageResponse(page('/collections/gifting'), ctx, async () => response, BUILD, cache)
    }
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(cache.store.size).toBe(0)
  })

  it('renders when the cache cannot be read', async () => {
    const cache = {
      match: vi.fn(async () => {
        throw new Error('cache down')
      }),
      put: vi.fn(async () => {}),
    }
    const response = await cachedPageResponse(page('/collections/gifting'), ctx, async () => html(), BUILD, cache)
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('<html>gifting</html>')
  })

  it('recognises React server render failures', () => {
    expect(renderFailed('<template data-dgst="1"></template>')).toBe(true)
    expect(renderFailed('$RX("B:1")')).toBe(true)
    expect(renderFailed('$RX=function(b,c){}')).toBe(false)
  })
})

describe('OpenNext page cache patch', () => {
  const worker = `
import { runWithCloudflareRequestContext } from "./cloudflare/init.js";
export default {
  async fetch(request, env, ctx) {
    return runWithCloudflareRequestContext(request, env, ctx, async () => {
      const reqOrResp = await middlewareHandler(request, env, ctx);
      if (reqOrResp instanceof Response) {
        return reqOrResp;
      }
      const { handler } = await import("./server-functions/default/handler.mjs");
      return handler(reqOrResp, env, ctx, request.signal);
    });
  },
};
`

  it('wraps the Next handler with the build ID and leaves middleware alone', () => {
    const patched = patchWorkerSource(worker, 'abc123')
    expect(patched).toContain('import { cachedPageResponse } from "./cloudflare/page-response-cache.js";')
    expect(patched).toContain(
      'return await cachedPageResponse(request, ctx, () => handler(reqOrResp, env, ctx, request.signal), "abc123");',
    )
    expect(patched).not.toContain('return handler(reqOrResp, env, ctx, request.signal);')
    expect(patched).toContain('return reqOrResp;')
    expect(patchWorkerSource(patched, 'abc123')).toBe(patched)
  })

  it('refuses to patch without a build ID', () => {
    expect(() => patchWorkerSource(worker, '')).toThrow(/build ID/)
  })
})
