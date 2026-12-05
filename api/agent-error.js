import { prefersJson, prefersMarkdown } from '../lib/agentic/accept.js'
import { buildHtmlError, buildJsonError, buildMarkdownError } from '../lib/agentic/errors.js'

export const config = {
  runtime: 'edge',
}

/**
 * Negotiated 404 fallback for Vercel (Accept-aware).
 * @param {Request} request
 */
export default function handler(request) {
  const url = new URL(request.url)
  const accept = request.headers.get('accept')
  const pathname = url.pathname

  if (prefersMarkdown(accept)) {
    return new Response(buildMarkdownError(pathname), {
      status: 404,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'no-store',
        Vary: 'Accept',
      },
    })
  }

  if (prefersJson(accept)) {
    return new Response(JSON.stringify(buildJsonError(pathname), null, 2), {
      status: 404,
      headers: {
        'Content-Type': 'application/problem+json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
        Vary: 'Accept',
      },
    })
  }

  return new Response(buildHtmlError(pathname), {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept',
    },
  })
}
