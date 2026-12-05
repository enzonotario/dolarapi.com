/**
 * Structured error bodies for agents (JSON problem details + Markdown 404).
 */

export const DOCS_HOME = 'https://dolarapi.com/docs/'
export const LLMS_TXT = 'https://dolarapi.com/llms.txt'
export const SITEMAP = 'https://dolarapi.com/sitemap.xml'
export const OPENAPI = 'https://dolarapi.com/openapi.json'

/**
 * @param {string} pathname
 * @param {{ status?: number, code?: string, title?: string, hint?: string }} [options]
 */
export function buildJsonError(pathname, options = {}) {
  const status = options.status ?? 404
  const code = options.code ?? 'not_found'
  const title = options.title ?? 'Not Found'
  const hint = options.hint ?? (
    `Consultá el OpenAPI en ${OPENAPI}, el índice para agentes en ${LLMS_TXT}, `
    + `o la documentación en ${DOCS_HOME}.`
  )

  return {
    type: `https://dolarapi.com/docs/uso.html#error-${code}`,
    title,
    status,
    detail: `No hay un recurso en ${pathname}. DolarApi sirve JSON estático por path; el path solicitado no existe.`,
    instance: pathname,
    code,
    hint,
  }
}

/**
 * @param {string} pathname
 */
export function buildMarkdownError(pathname) {
  return [
    '# 404 — Página no encontrada',
    '',
    `No existe un documento en \`${pathname}\`.`,
    '',
    '## Qué hacer',
    '',
    `- Documentación: ${DOCS_HOME}`,
    `- Índice para agentes (llms.txt): ${LLMS_TXT}`,
    `- Sitemap: ${SITEMAP}`,
    `- OpenAPI Argentina: ${OPENAPI}`,
    '',
    'La API pública vive bajo `/v1/*` (JSON estático). Preferí siempre el OpenAPI de la región.',
    '',
  ].join('\n')
}

/**
 * @param {string} pathname
 */
export function buildHtmlError(pathname) {
  const safePath = pathname.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return `<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>404 — No encontrado | DolarApi.com</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <main>
    <h1>404 — Página no encontrada</h1>
    <p>No existe un documento en <code>${safePath}</code>.</p>
    <p>Recursos útiles:</p>
    <ul>
      <li><a href="${DOCS_HOME}">Documentación</a></li>
      <li><a href="${LLMS_TXT}">llms.txt para agentes</a></li>
      <li><a href="${SITEMAP}">Sitemap</a></li>
      <li><a href="${OPENAPI}">OpenAPI</a></li>
    </ul>
  </main>
</body>
</html>
`
}
