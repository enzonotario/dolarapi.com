import { buildJsonError } from '../lib/agentic/errors.js'

export const config = {
  runtime: 'edge',
}

/**
 * Fallback for missing static API paths (filesystem miss → this function).
 * @param {Request} request
 */
export default function handler(request) {
  const url = new URL(request.url)
  const payload = buildJsonError(url.pathname)

  return new Response(JSON.stringify(payload, null, 2), {
    status: 404,
    headers: {
      'Content-Type': 'application/problem+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      Vary: 'Accept',
    },
  })
}
