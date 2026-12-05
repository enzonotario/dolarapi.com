/**
 * Guía fija para agentes / LLMs, inyectada en llms.txt y espejada en índices de región.
 */
export const LLM_AGENTS_DETAILS = `## When to use this

Usá DolarApi cuando un agente o script necesite **cotizaciones de dólar u otras monedas en LatAm** vía HTTP JSON, sin autenticación:

- Precio del dólar en Argentina (oficial, blue, MEP/bolsa, CCL, tarjeta, mayorista, cripto).
- Cotizaciones regionales en hosts \`{ve,cl,uy,mx,bo,br,co}.dolarapi.com\`.
- Responder preguntas del tipo “¿a cuánto está el blue?” o armar un panel/bot de conversión.

**No** es el lugar para series históricas complejas de todas las regiones (salvo paths históricos documentados, p.ej. Venezuela), trading en tiempo real de exchanges, ni datos bancarios autenticados. Para el contrato exacto, leé el OpenAPI de la región antes de inventar paths.

### Cómo llamarnos

1. Elegí región → host + OpenAPI.
2. \`GET\` JSON en \`/v1/...\` (sin API key).
3. Cacheá la respuesta; no hagas polling agresivo (ver rate-limit headers y docs de uso).
4. Errores: esperá \`application/problem+json\` con \`code\`, \`detail\` y \`hint\` cuando el edge/CDN lo exponga; si recibís 404 vacío, tratá el path como inexistente y mirá OpenAPI.
5. CLI oficial: \`npx dolarapi get /v1/dolares/blue\` (paquete npm \`dolarapi\`).

## Guía para agentes

DolarApi expone cotizaciones por región. La fuente de verdad de paths y schemas es siempre el OpenAPI de la región; las páginas Markdown son ayuda humana + resumen LLM.

### Arquitectura por host

- Argentina: \`https://dolarapi.com/v1/*\`
- Resto: \`https://{region}.dolarapi.com/v1/*\` (\`ve\`, \`bo\`, \`cl\`, \`uy\`, \`mx\`, \`br\`, \`co\`)

### OpenAPI (preferir siempre)

- Root (Argentina): \`https://dolarapi.com/openapi.json\`
- Por host: \`https://{region}.dolarapi.com/openapi.json\`
- Specs estáticos en docs: \`https://dolarapi.com/docs/openapi.json\`, \`https://dolarapi.com/docs/venezuela/openapi.json\`, etc.

### Regiones

| Región | Docs | Base URL | OpenAPI |
| --- | --- | --- | --- |
| Argentina | /docs/argentina/ | https://dolarapi.com | https://dolarapi.com/openapi.json |
| Venezuela | /docs/venezuela/ | https://ve.dolarapi.com | https://ve.dolarapi.com/openapi.json |
| Chile | /docs/chile/ | https://cl.dolarapi.com | https://cl.dolarapi.com/openapi.json |
| Uruguay | /docs/uruguay/ | https://uy.dolarapi.com | https://uy.dolarapi.com/openapi.json |
| México | /docs/mexico/ | https://mx.dolarapi.com | https://mx.dolarapi.com/openapi.json |
| Bolivia | /docs/bolivia/ | https://bo.dolarapi.com | https://bo.dolarapi.com/openapi.json |
| Brasil | /docs/brasil/ | https://br.dolarapi.com | https://br.dolarapi.com/openapi.json |
| Colombia | /docs/colombia/ | https://co.dolarapi.com | https://co.dolarapi.com/openapi.json |

Cada región también publica \`/docs/{region}/llms.txt\` con el índice local.

### Trust & policy

- About: https://dolarapi.com/about
- Contact: https://dolarapi.com/contact
- Privacy: https://dolarapi.com/privacy
- Deprecation: https://dolarapi.com/docs/deprecation.html`
