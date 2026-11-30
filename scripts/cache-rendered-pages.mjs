/**
 * Wires the page-response cache into the OpenNext worker after `opennextjs-cloudflare build`.
 * The build copies a fresh worker.js, so this has to run on every build that is deployed.
 * The Next build ID is baked into the call so each deploy uses its own cache entries.
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const INIT_IMPORT = 'import { runWithCloudflareRequestContext } from "./cloudflare/init.js";'
const CACHE_IMPORT = 'import { cachedPageResponse } from "./cloudflare/page-response-cache.js";'
const DIRECT_CALL = 'return handler(reqOrResp, env, ctx, request.signal);'

function cachedCall(buildId) {
  return `return await cachedPageResponse(request, ctx, () => handler(reqOrResp, env, ctx, request.signal), ${JSON.stringify(buildId)});`
}

export function patchWorkerSource(source, buildId) {
  if (!buildId) throw new Error('A Next build ID is required to patch the page cache.')
  if (source.includes(CACHE_IMPORT) && source.includes(cachedCall(buildId)) && !source.includes(DIRECT_CALL)) {
    return source
  }
  if (!source.includes(INIT_IMPORT)) {
    throw new Error('OpenNext worker.js no longer imports runWithCloudflareRequestContext. The page cache patch needs updating.')
  }
  if (!source.includes(DIRECT_CALL)) {
    throw new Error('OpenNext worker.js no longer calls the Next handler directly. The page cache patch needs updating.')
  }
  return source.replace(INIT_IMPORT, `${INIT_IMPORT}\n${CACHE_IMPORT}`).replace(DIRECT_CALL, cachedCall(buildId))
}

export function applyPageCachePatch(outputDir = path.join(root, '.open-next'), nextDir = path.join(root, '.next')) {
  const buildId = readFileSync(path.join(nextDir, 'BUILD_ID'), 'utf8').trim()
  const workerPath = path.join(outputDir, 'worker.js')
  const source = readFileSync(workerPath, 'utf8')
  const patched = patchWorkerSource(source, buildId)
  if (patched !== source) writeFileSync(workerPath, patched)
  copyFileSync(
    path.join(root, 'cloudflare', 'page-response-cache.mjs'),
    path.join(outputDir, 'cloudflare', 'page-response-cache.js'),
  )
}

function isDirectRun() {
  const entry = process.argv[1]
  if (!entry) return false
  return import.meta.url === pathToFileURL(path.resolve(entry)).href
}

if (isDirectRun()) {
  applyPageCachePatch()
  console.log('Cached rendered collection pages in .open-next/worker.js')
}
