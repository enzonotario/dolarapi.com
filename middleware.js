/**
 * Vercel Routing Middleware — Markdown negotiation for docs URLs.
 * Production traffic for dolarapi.com is Cloudflare Pages (`functions/_middleware.js`);
 * this file covers Vercel previews / cron host. Homepage `/` also has routes in vercel.json;
 * API JSON 404s fall through to /api/json-error after filesystem miss.
 */

import { next, rewrite } from '@vercel/functions'
import { prefersMarkdown } from './lib/agentic/accept.js'
import { buildMarkdownError } from './lib/agentic/errors.js'
import { docsMarkdownTwin, isHomepagePath, isStaticAssetPath } from './lib/agentic/paths.js'

export const config = {
  matcher: [
    '/',
    '/docs',
    '/docs/',
    '/docs/index.html',
    '/docs/:path*',
  ],
}

const BYPASS = 'x-dolarapi-middleware-bypass'
const VARY_ACCEPT = { Vary: 'Accept' }
const CONDITIONAL_HEADERS = [
  'if-match',
  'if-none-match',
  'if-modified-since',
  'if-unmodified-since',
]

/**
 * @param {string} body
 * @param {number} status
 */
function markdownResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ...VARY_ACCEPT,
    },
  })
}

/**
 * @param {Request} request
 */
export default async function middleware(request) {
  if (request.headers.get(BYPASS) === '1')
    return next()

  const url = new URL(request.url)
  const { pathname } = url
  const accept = request.headers.get('accept')

  if (isStaticAssetPath(pathname) && !pathname.endsWith('.md') && !pathname.endsWith('.html'))
    return next()

  if (isHomepagePath(pathname) || pathname === '/docs' || pathname === '/docs/') {
    if (prefersMarkdown(accept)) {
      return rewrite(new URL('/docs/index.md', url.origin), {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          ...VARY_ACCEPT,
        },
      })
    }
    return next({ headers: { ...VARY_ACCEPT } })
  }

  if (!prefersMarkdown(accept))
    return next({ headers: { ...VARY_ACCEPT } })

  const twin = docsMarkdownTwin(pathname)
  if (!twin)
    return next({ headers: { ...VARY_ACCEPT } })

  const probeHeaders = new Headers(request.headers)
  probeHeaders.set(BYPASS, '1')
  for (const name of CONDITIONAL_HEADERS)
    probeHeaders.delete(name)

  try {
    const twinRes = await fetch(new URL(twin, url.origin), {
      method: 'GET',
      headers: probeHeaders,
    })
    if (twinRes.ok) {
      return rewrite(new URL(twin, url.origin), {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          ...VARY_ACCEPT,
        },
      })
    }
  }
  catch {
    return new Response('Markdown twin probe failed', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        ...VARY_ACCEPT,
      },
    })
  }

  // Missing docs path with Accept: text/markdown
  return markdownResponse(buildMarkdownError(pathname), 404)
}
