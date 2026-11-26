export const IMAGE_CACHE_SECONDS: number

export function negotiatedFormat(accept: string | null | undefined): string

export function imageCacheKey(url: URL, accept: string | null | undefined): Request

export function cacheableImageResponse(response: Response): Response | null

export function cachedImageResponse(
  request: Request,
  url: URL,
  ctx: { waitUntil?: (promise: Promise<unknown>) => void } | undefined,
  load: () => Promise<Response>,
  cacheStore?: {
    match(key: Request): Promise<Response | undefined>
    put(key: Request, response: Response): Promise<void>
  } | null,
): Promise<Response>
