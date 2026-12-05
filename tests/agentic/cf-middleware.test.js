import { describe, expect, it, vi } from 'vitest'
import { onRequest } from '../../functions/_middleware.js'

/**
 * @param {Partial<Request>} init
 * @param {{ next?: Response, assets?: Record<string, Response> }} stubs
 */
function makeContext(url, init = {}, stubs = {}) {
  const request = new Request(url, init)
  const assets = stubs.assets || {}
  return {
    request,
    next: vi.fn(async () => stubs.next || new Response('ok', { status: 200 })),
    env: {
      ASSETS: {
        fetch: vi.fn(async (input) => {
          const path = new URL(input, url).pathname
          if (assets[path])
            return assets[path]
          return new Response('missing', { status: 404 })
        }),
      },
    },
  }
}

describe('Cloudflare Pages onRequest', () => {
  it('sirve Markdown en /docs/ con Accept text/markdown', async () => {
    const body = '# DolarApi\n\nGuía para agentes con más de veinte caracteres.'
    const ctx = makeContext('https://dolarapi.com/docs/', {
      headers: { Accept: 'text/markdown' },
    }, {
      assets: {
        '/docs/index.md': new Response(body, { status: 200 }),
      },
    })

    const res = await onRequest(ctx)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('text/markdown')
    expect(res.headers.get('Vary')).toMatch(/Accept/i)
    expect(await res.text()).toContain('Guía para agentes')
    expect(ctx.next).not.toHaveBeenCalled()
  })

  it('devuelve JSON problem details en 404 de API', async () => {
    const ctx = makeContext('https://dolarapi.com/ar/v1/no-existe', {
      headers: { Accept: 'application/json' },
    }, {
      next: new Response('', { status: 404, headers: { 'Content-Length': '0' } }),
    })

    const res = await onRequest(ctx)
    expect(res.status).toBe(404)
    expect(res.headers.get('Content-Type')).toContain('application/problem+json')
    const json = await res.json()
    expect(json.code).toBe('not_found')
    expect(json.hint).toContain('openapi.json')
  })

  it('devuelve Markdown 404 para paths inexistentes con Accept markdown', async () => {
    const ctx = makeContext('https://dolarapi.com/__ora-404-probe', {
      headers: { Accept: 'text/markdown' },
    }, {
      next: new Response('', { status: 404, headers: { 'Content-Length': '0' } }),
    })

    const res = await onRequest(ctx)
    expect(res.status).toBe(404)
    expect(res.headers.get('Content-Type')).toContain('text/markdown')
    const text = await res.text()
    expect(text.length).toBeGreaterThan(20)
    expect(text).toContain('llms.txt')
  })

  it('añade Vary: Accept sin confundirlo con Accept-Encoding', async () => {
    const ctx = makeContext('https://dolarapi.com/docs/', {
      headers: { Accept: 'text/html' },
    }, {
      next: new Response('<html></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html', Vary: 'Accept-Encoding' },
      }),
    })

    const res = await onRequest(ctx)
    const vary = res.headers.get('Vary') || ''
    expect(vary.toLowerCase().split(',').map(s => s.trim())).toEqual(
      expect.arrayContaining(['accept-encoding', 'accept']),
    )
  })

  it('aplica JSON 404 también a rutas API con extensión .json', async () => {
    const ctx = makeContext('https://dolarapi.com/ar/v1/no-existe.json', {
      headers: { Accept: 'application/json' },
    }, {
      next: new Response('<html>404</html>', {
        status: 404,
        headers: { 'Content-Type': 'text/html' },
      }),
    })

    const res = await onRequest(ctx)
    expect(res.status).toBe(404)
    expect(res.headers.get('Content-Type')).toContain('application/problem+json')
  })
})
