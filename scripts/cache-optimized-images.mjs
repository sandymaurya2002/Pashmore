/**
 * Wires the image-response cache into the OpenNext worker after `opennextjs-cloudflare build`.
 * The build copies a fresh worker.js, so this has to run on every build that is deployed.
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const IMAGE_IMPORT =
  'import { handleCdnCgiImageRequest, handleImageRequest, isCdnCgiImageRequest } from "./cloudflare/images.js";'
const CACHE_IMPORT = 'import { cachedImageResponse } from "./cloudflare/image-response-cache.js";'
const DIRECT_CALL = 'return await handleImageRequest(url, request.headers, env);'
const CACHED_CALL =
  'return await cachedImageResponse(request, url, ctx, () => handleImageRequest(url, request.headers, env));'

export function patchWorkerSource(source) {
  if (source.includes(CACHE_IMPORT) && source.includes(CACHED_CALL) && !source.includes(DIRECT_CALL)) {
    return source
  }
  if (!source.includes(IMAGE_IMPORT)) {
    throw new Error('OpenNext worker.js no longer imports handleImageRequest. The image cache patch needs updating.')
  }
  if (!source.includes(DIRECT_CALL)) {
    throw new Error('OpenNext worker.js no longer calls handleImageRequest directly. The image cache patch needs updating.')
  }
  return source.replace(IMAGE_IMPORT, `${IMAGE_IMPORT}\n${CACHE_IMPORT}`).replace(DIRECT_CALL, CACHED_CALL)
}

export function applyImageCachePatch(outputDir = path.join(root, '.open-next')) {
  const workerPath = path.join(outputDir, 'worker.js')
  const source = readFileSync(workerPath, 'utf8')
  const patched = patchWorkerSource(source)
  if (patched !== source) writeFileSync(workerPath, patched)
  copyFileSync(
    path.join(root, 'cloudflare', 'image-response-cache.mjs'),
    path.join(outputDir, 'cloudflare', 'image-response-cache.js'),
  )
}

function isDirectRun() {
  const entry = process.argv[1]
  if (!entry) return false
  return import.meta.url === pathToFileURL(path.resolve(entry)).href
}

if (isDirectRun()) {
  applyImageCachePatch()
  console.log('Cached /_next/image responses in .open-next/worker.js')
}
