/**
 * Cloudflare Pages middleware — agentic negotiation for the static JSON API + docs.
 *
 * Edge reality (see Cloudflare Rules on dolarapi.com):
 * - Redirect: `/` → `/docs/` on dolarapi.com (homepage checks use curl -L).
 * - Rewrite: `/v1/*` → `/ar/v1/*` (and region hosts → `/{region}/…`).
 * So negotiation must succeed on `/docs/`, and API misses arrive as `/{region}/v1/…`.
 */

import { prefersJson, prefersMarkdown } from '../lib/agentic/accept.js'
import { buildHtmlError, buildJsonError, buildMarkdownError } from '../lib/agentic/errors.js'
import {
  docsMarkdownTwin,
  isApiPath,
  isHomepagePath,
  isStaticAssetPath,
} from '../lib/agentic/paths.js'

const VARY = { Vary: 'Accept' }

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
      'Access-Control-Allow-Origin': '*',
      ...VARY,
    },
  })
}

/**
 * @param {Record<string, unknown>} payload
 * @param {number} status
 */
function jsonResponse(payload, status = 404) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/problem+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      ...VARY,
    },
  })
}

/**
 * @param {string} body
 * @param {number} status
 */
function htmlResponse(body, status = 404) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      ...VARY,
    },
  })
}

/**
 * @param {Response} response
 */
function withVaryAccept(response) {
  const headers = new Headers(response.headers)
  const existing = headers.get('Vary')
  if (!existing) {
    headers.set('Vary', 'Accept')
  }
  else {
    const parts = existing.split(',').map(part => part.trim()).filter(Boolean)
    const hasAccept = parts.some(part => part.toLowerCase() === 'accept')
    if (!hasAccept)
      headers.set('Vary', [...parts, 'Accept'].join(', '))
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * @param {EventContext} context
 */
export async function onRequest(context) {
  const { request, next, env } = context
  const url = new URL(request.url)
  const { pathname } = url
  const accept = request.headers.get('Accept')

  if (request.method !== 'GET' && request.method !== 'HEAD')
    return next()

  const looksLikeStaticAsset = isStaticAssetPath(pathname)
    && !pathname.endsWith('.md')
    && !pathname.endsWith('.html')

  // Homepage / docs index: Markdown twin (CF redirects `/` → `/docs/` before origin).
  if (!looksLikeStaticAsset && isHomepagePath(pathname) && prefersMarkdown(accept)) {
    const mdUrl = new URL('/docs/index.md', url.origin)
    const md = await env.ASSETS.fetch(mdUrl)
    if (md.ok) {
      const body = request.method === 'HEAD' ? null : await md.text()
      return markdownResponse(body ?? '', 200)
    }
  }

  // Other docs pages: serve `.md` twin when requested.
  if (!looksLikeStaticAsset && pathname.startsWith('/docs') && prefersMarkdown(accept) && !pathname.endsWith('.md')) {
    const twin = docsMarkdownTwin(pathname)
    if (twin) {
      const md = await env.ASSETS.fetch(new URL(twin, url.origin))
      if (md.ok) {
        const body = request.method === 'HEAD' ? null : await md.text()
        return markdownResponse(body ?? '', 200)
      }
    }
  }

  const response = await next()

  if (response.status !== 404) {
    if (looksLikeStaticAsset)
      return response
    return prefersMarkdown(accept) || prefersJson(accept) || isHomepagePath(pathname)
      ? withVaryAccept(response)
      : response
  }

  // Structured errors for static misses (incl. /ar/v1/foo.json and empty CF 404s).
  if (isApiPath(pathname) || prefersJson(accept))
    return jsonResponse(buildJsonError(pathname), 404)

  if (prefersMarkdown(accept))
    return markdownResponse(buildMarkdownError(pathname), 404)

  if (looksLikeStaticAsset)
    return response

  // Prefer our HTML 404 body when the platform returned an empty/generic miss.
  const existingType = response.headers.get('Content-Type') || ''
  const length = response.headers.get('Content-Length')
  if (!existingType.includes('text/html') || length === '0')
    return htmlResponse(buildHtmlError(pathname), 404)

  return withVaryAccept(response)
}
