/**
 * Path helpers for the static JSON API + docs site.
 */

const REGION_BY_HOST = {
  'dolarapi.com': 'ar',
  'www.dolarapi.com': 'ar',
  'cl.dolarapi.com': 'cl',
  've.dolarapi.com': 've',
  'uy.dolarapi.com': 'uy',
  'mx.dolarapi.com': 'mx',
  'bo.dolarapi.com': 'bo',
  'br.dolarapi.com': 'br',
  'co.dolarapi.com': 'co',
}

const REGION_PREFIXES = new Set(['ar', 'cl', 've', 'uy', 'mx', 'bo', 'br', 'co'])

/**
 * @param {string} host
 */
export function regionFromHost(host) {
  const bare = host.split(':')[0]?.toLowerCase() || ''
  return REGION_BY_HOST[bare] ?? null
}

/**
 * @param {string} pathname
 */
export function isHomepagePath(pathname) {
  return pathname === '/' || pathname === '/docs' || pathname === '/docs/' || pathname === '/docs/index.html'
}

/**
 * Public API path (`/v1/...`) or already-rewritten static path (`/ar/v1/...`).
 * @param {string} pathname
 */
export function isApiPath(pathname) {
  if (pathname === '/v1' || pathname.startsWith('/v1/'))
    return true
  const parts = pathname.split('/').filter(Boolean)
  return parts.length >= 2 && REGION_PREFIXES.has(parts[0]) && parts[1] === 'v1'
}

/**
 * Map a request URL to the static filesystem path under dist/static.
 * @param {URL} url
 * @returns {string | null}
 */
export function apiStaticPath(url) {
  const { pathname, host } = url
  const parts = pathname.split('/').filter(Boolean)

  if (parts[0] === 'v1') {
    const region = regionFromHost(host) || 'ar'
    return `/${region}${pathname}`.replace(/\/$/, '')
  }

  if (REGION_PREFIXES.has(parts[0]) && parts[1] === 'v1')
    return pathname.replace(/\/$/, '') || pathname

  return null
}

/**
 * Candidate static URLs to probe for an API path (directory index.json).
 * @param {string} staticPath
 */
export function apiProbePaths(staticPath) {
  const base = staticPath.replace(/\/$/, '')
  return [
    `${base}/index.json`,
    base,
    `${base}.json`,
  ]
}

/**
 * @param {string} pathname
 */
export function isStaticAssetPath(pathname) {
  return /\.(?:js|css|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|txt|xml|json|md)$/i.test(pathname)
    || pathname.startsWith('/docs/assets/')
    || pathname.startsWith('/api/')
}

/**
 * Best-effort Markdown twin for a docs HTML path.
 * @param {string} pathname
 */
export function docsMarkdownTwin(pathname) {
  if (!pathname.startsWith('/docs'))
    return null

  if (pathname.endsWith('.md'))
    return pathname

  let path = pathname
  if (path.endsWith('.html'))
    path = path.slice(0, -5)
  if (path.endsWith('/index'))
    path = path.slice(0, -6)
  if (path.endsWith('/'))
    path = path.slice(0, -1)
  if (path === '/docs' || path === '')
    return '/docs/index.md'
  return `${path}.md`
}
