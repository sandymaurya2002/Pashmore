export const PAGE_CACHE_SECONDS: number

export function pageCurrency(request: { headers: Headers; cf?: { country?: unknown } | null }): 'INR' | 'USD'

export function isCacheablePageRequest(request: Request): boolean

export function pageCacheKey(request: Request, buildId: string): Request

export function renderFailed(html: string): boolean

export function cachedPageResponse(
  request: Request,
  ctx: { waitUntil?: (promise: Promise<unknown>) => void } | undefined,
  render: () => Promise<Response>,
  buildId: string,
  cacheStore?: {
    match(key: Request): Promise<Response | undefined>
    put(key: Request, response: Response): Promise<void>
  } | null,
): Promise<Response>
