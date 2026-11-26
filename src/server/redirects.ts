import { asArray, asNumber, asRecord, asString } from '@/lib/normalize/primitives'
import { workerFetch } from '@/server/worker'

/**
 * Redirects managed in the admin dashboard (SEO & Redirects), applied by the
 * middleware. The list is held per server instance for a minute so page loads
 * never wait on the Worker; if it is unreachable, no redirects apply.
 *
 * A resolved list is also stored in the colo Cache API. Cloudflare isolates are
 * short-lived, so the in-memory table misses often and every miss used to call
 * the API Worker. Pending fetch Promises are still never shared across
 * invocations — awaiting another request's in-flight load can throw "promise
 * was created by a request that has since ended" / cross-request I/O errors.
 */

export interface Redirect {
  toPath: string
  statusCode: 301 | 302 | 307 | 308
}

const TTL_MS = 60_000
const RETRY_AFTER_FAILURE_MS = 15_000
const STATUS_CODES = new Set([301, 302, 307, 308])
/** Cache-key only. Nothing is fetched from this host. */
const SHARED_CACHE_URL = 'https://cache.pashmore.internal/content/redirects'

let table: { redirects: Map<string, Redirect>; expiresAt: number } | null = null

interface SharedCache {
  match(input: string): Promise<Response | undefined>
  put(input: string, response: Response): Promise<void>
}

function sharedCache(): SharedCache | null {
  try {
    const cache = (globalThis as { caches?: { default?: Partial<SharedCache> } }).caches?.default
    if (!cache || typeof cache.match !== 'function' || typeof cache.put !== 'function') return null
    return cache as SharedCache
  } catch {
    return null
  }
}

async function readShared(): Promise<unknown | undefined> {
  const cache = sharedCache()
  if (!cache) return undefined
  try {
    const hit = await cache.match(SHARED_CACHE_URL)
    if (!hit) return undefined
    return await hit.json()
  } catch {
    return undefined
  }
}

function rememberShared(data: unknown): void {
  const cache = sharedCache()
  if (!cache) return
  try {
    const response = new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${TTL_MS / 1000}`,
      },
    })
    // Do not await. The in-memory table already serves this isolate, and a cache
    // write must not delay the page or share a Promise with the next request.
    void cache.put(SHARED_CACHE_URL, response).catch(() => {})
  } catch {
    // A cache write must never fail the page.
  }
}

/** Same rule as the Worker: no query or hash, no trailing slash, lower case. */
export function normalizeRedirectPath(path: string): string {
  const clean = path.trim().split(/[?#]/)[0]!.replace(/\/+$/, '').toLowerCase()
  return clean.startsWith('/') ? clean || '/' : `/${clean}`
}

export function parseRedirects(data: unknown): Map<string, Redirect> {
  const redirects = new Map<string, Redirect>()
  for (const entry of asArray(data)) {
    const row = asRecord(entry)
    const fromPath = asString(row.fromPath)
    const toPath = asString(row.toPath).trim()
    const statusCode = asNumber(row.statusCode, 301)
    if (!fromPath.startsWith('/') || !STATUS_CODES.has(statusCode)) continue
    if (!toPath.startsWith('/') && !toPath.startsWith('https://')) continue
    if (toPath.startsWith('//')) continue
    redirects.set(normalizeRedirectPath(fromPath), {
      toPath,
      statusCode: statusCode as Redirect['statusCode'],
    })
  }
  return redirects
}

async function load(): Promise<Map<string, Redirect>> {
  const shared = await readShared()
  if (shared !== undefined) {
    const redirects = parseRedirects(shared)
    table = { redirects, expiresAt: Date.now() + TTL_MS }
    return redirects
  }

  try {
    const { data } = await workerFetch<unknown>('/content/redirects', {
      cache: 'no-store',
      timeoutMs: 3_000,
    })
    const redirects = parseRedirects(data)
    table = { redirects, expiresAt: Date.now() + TTL_MS }
    rememberShared(data)
    return redirects
  } catch (error) {
    console.error('[redirects] Could not load redirects:', (error as Error)?.message)
    const redirects = table?.redirects ?? new Map<string, Redirect>()
    table = { redirects, expiresAt: Date.now() + RETRY_AFTER_FAILURE_MS }
    return redirects
  }
}

export async function findRedirect(pathname: string): Promise<Redirect | null> {
  const cached = table && table.expiresAt > Date.now() ? table.redirects : null
  // Misses always load in this request. Concurrent first hits may each call the
  // Worker once; that is preferred over sharing a pending Promise across isolates.
  const redirects = cached ?? (await load())
  const from = normalizeRedirectPath(pathname)
  const match = redirects.get(from)
  if (!match) return null
  if (match.toPath.startsWith('/') && normalizeRedirectPath(match.toPath) === from) return null
  return match
}
