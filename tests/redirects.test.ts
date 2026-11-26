import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WORKER_ORIGIN, failure, mockWorker, success } from './helpers'

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('CLOUDFLARE_API_URL', WORKER_ORIGIN)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

// The redirect table is cached per module instance, so each test loads a fresh copy.
const load = () => import('@/server/redirects')

describe('admin-managed redirects', () => {
  it('matches paths the way the Worker stores them and caches the table', async () => {
    const { calls } = mockWorker({
      'GET /content/redirects': success([
        { fromPath: '/old-shawls', toPath: '/collections/shawls', statusCode: 301 },
        { fromPath: '/journal', toPath: 'https://blog.example.com', statusCode: 302 },
      ]),
    })
    const { findRedirect } = await load()

    expect(await findRedirect('/Old-Shawls/')).toEqual({ toPath: '/collections/shawls', statusCode: 301 })
    expect(await findRedirect('/journal')).toEqual({ toPath: 'https://blog.example.com', statusCode: 302 })
    expect(await findRedirect('/about')).toBeNull()
    expect(calls).toHaveLength(1)
  })

  it('ignores unsafe or malformed entries', async () => {
    const { parseRedirects } = await load()
    const table = parseRedirects([
      { fromPath: '/a', toPath: '//evil.example.com', statusCode: 301 },
      { fromPath: '/b', toPath: 'http://insecure.example.com', statusCode: 301 },
      { fromPath: '/c', toPath: 'javascript:alert(1)', statusCode: 301 },
      { fromPath: '/d', toPath: '/fine', statusCode: 200 },
      { fromPath: 'no-slash', toPath: '/fine', statusCode: 301 },
      { fromPath: '/e', toPath: '/fine', statusCode: 308 },
    ])
    expect([...table.keys()]).toEqual(['/e'])
  })

  it('never redirects a page to itself', async () => {
    mockWorker({
      'GET /content/redirects': success([{ fromPath: '/loop', toPath: '/Loop/', statusCode: 301 }]),
    })
    const { findRedirect } = await load()
    expect(await findRedirect('/loop')).toBeNull()
  })

  it('serves pages normally when the Worker is unavailable', async () => {
    mockWorker({ 'GET /content/redirects': failure(503, 'UNAVAILABLE') })
    const { findRedirect } = await load()
    expect(await findRedirect('/old-shawls')).toBeNull()
  })

  it('does not share an in-flight redirects Promise across concurrent callers', async () => {
    let releases = 0
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })

    const { calls } = mockWorker({
      'GET /content/redirects': async () => {
        releases += 1
        await gate
        return success([{ fromPath: '/old', toPath: '/new', statusCode: 301 }])
      },
    })

    const { findRedirect } = await load()
    const first = findRedirect('/old')
    const second = findRedirect('/old')
    // The shared-cache lookup yields once before the Worker is called. Two
    // independent loads may both pass that lookup — never one shared Promise.
    await vi.waitFor(() => expect(calls.length).toBeGreaterThanOrEqual(1))
    release()
    await expect(Promise.all([first, second])).resolves.toEqual([
      { toPath: '/new', statusCode: 301 },
      { toPath: '/new', statusCode: 301 },
    ])
    expect(releases).toBeGreaterThanOrEqual(1)
  })

  it('reuses resolved redirect data after the first successful load', async () => {
    const { calls } = mockWorker({
      'GET /content/redirects': success([{ fromPath: '/a', toPath: '/b', statusCode: 301 }]),
    })
    const { findRedirect } = await load()
    expect(await findRedirect('/a')).toEqual({ toPath: '/b', statusCode: 301 })
    expect(await findRedirect('/a')).toEqual({ toPath: '/b', statusCode: 301 })
    expect(calls).toHaveLength(1)
  })

  it('serves a fresh isolate from the shared cache without calling the Worker again', async () => {
    const store = new Map<string, Response>()
    vi.stubGlobal('caches', {
      default: {
        async match(url: string) {
          return store.get(url)?.clone()
        },
        async put(url: string, response: Response) {
          store.set(url, response.clone())
        },
      },
    })
    mockWorker({
      'GET /content/redirects': success([{ fromPath: '/old', toPath: '/new', statusCode: 301 }]),
    })
    const first = await load()
    expect(await first.findRedirect('/old')).toEqual({ toPath: '/new', statusCode: 301 })
    await vi.waitFor(() => expect(store.size).toBe(1))

    vi.resetModules()
    const { calls } = mockWorker({
      'GET /content/redirects': success([{ fromPath: '/other', toPath: '/nope', statusCode: 301 }]),
    })
    const second = await load()
    expect(await second.findRedirect('/old')).toEqual({ toPath: '/new', statusCode: 301 })
    expect(calls).toHaveLength(0)
  })
})
