/**
 * Content negotiation helpers (acceptmarkdown.com / RFC 9110).
 */

const TYPE_HTML = 'text/html'
const TYPE_MARKDOWN = 'text/markdown'
const TYPE_JSON = 'application/json'
const TYPE_PROBLEM = 'application/problem+json'

/**
 * @param {string} type
 * @param {string} range
 */
function matchesType(type, range) {
  if (range === '*/*')
    return true
  if (range.endsWith('/*'))
    return type.startsWith(range.slice(0, -1))
  return type === range
}

/**
 * Specificity: exact > type/* > star-star
 * @param {string} range
 */
function specificity(range) {
  if (range === '*/*')
    return 0
  if (range.endsWith('/*'))
    return 1
  return 2
}

/**
 * @param {string | null} acceptHeader
 * @returns {{ type: string, q: number, index: number }[]}
 */
export function parseAccept(acceptHeader) {
  if (!acceptHeader || !acceptHeader.trim())
    return []

  return acceptHeader.split(',').map((part, index) => {
    const bits = part.trim().split(';').map(s => s.trim())
    const type = bits[0]?.toLowerCase() || ''
    let q = 1
    for (const param of bits.slice(1)) {
      if (param.toLowerCase().startsWith('q=')) {
        const value = Number.parseFloat(param.slice(2))
        q = Number.isFinite(value) ? value : 0
      }
    }
    return { type, q, index }
  }).filter(entry => entry.type)
}

/**
 * Pick the best server type for the Accept header.
 * Ranking: higher q, then higher specificity, then earlier Accept order,
 * then earlier serverTypes order (default representation).
 *
 * @param {string | null} acceptHeader
 * @param {string[]} serverTypes
 * @returns {string | null} null → 406
 */
export function negotiate(acceptHeader, serverTypes) {
  const entries = parseAccept(acceptHeader)
  if (entries.length === 0)
    return serverTypes[0] ?? null

  /** @type {{ type: string, q: number, specificity: number, index: number, serverIndex: number }[]} */
  const scored = []

  for (let serverIndex = 0; serverIndex < serverTypes.length; serverIndex++) {
    const type = serverTypes[serverIndex]
    // RFC 9110 §12.5.1: pick the most specific matching range, then use that range's q.
    let best = null
    for (const entry of entries) {
      if (!matchesType(type, entry.type))
        continue
      const spec = specificity(entry.type)
      if (
        !best
        || spec > best.specificity
        || (spec === best.specificity && entry.index < best.index)
      ) {
        best = { q: entry.q, specificity: spec, index: entry.index }
      }
    }
    if (best && best.q > 0)
      scored.push({ type, serverIndex, ...best })
  }

  if (scored.length === 0)
    return null

  scored.sort((a, b) => {
    if (b.q !== a.q)
      return b.q - a.q
    if (b.specificity !== a.specificity)
      return b.specificity - a.specificity
    if (a.index !== b.index)
      return a.index - b.index
    return a.serverIndex - b.serverIndex
  })

  return scored[0].type
}

/**
 * @param {string | null} acceptHeader
 */
export function prefersMarkdown(acceptHeader) {
  return negotiate(acceptHeader, [TYPE_HTML, TYPE_MARKDOWN]) === TYPE_MARKDOWN
}

/**
 * @param {string | null} acceptHeader
 */
export function prefersJson(acceptHeader) {
  const choice = negotiate(acceptHeader, [TYPE_HTML, TYPE_MARKDOWN, TYPE_JSON, TYPE_PROBLEM])
  return choice === TYPE_JSON || choice === TYPE_PROBLEM
}

export const MEDIA = {
  HTML: TYPE_HTML,
  MARKDOWN: TYPE_MARKDOWN,
  JSON: TYPE_JSON,
  PROBLEM: TYPE_PROBLEM,
}
