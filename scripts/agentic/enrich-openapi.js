/**
 * Enrich OpenAPI specs for agent readiness (static-only, no Workers):
 * - RFC 9457 ProblemDetails for 4xx/5xx
 * - Inline typed response schemas (function-calling friendly)
 * - Stronger property descriptions / formats
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const publicDir = join(root, 'docs/public')

const PROBLEM = {
  type: 'object',
  title: 'ProblemDetails',
  description: 'RFC 9457 problem details for API errors.',
  additionalProperties: true,
  required: ['title', 'status', 'detail', 'code'],
  properties: {
    type: {
      type: 'string',
      format: 'uri',
      description: 'URI that identifies the problem type.',
      example: 'https://dolarapi.com/docs/uso.html#error-not_found',
    },
    title: {
      type: 'string',
      description: 'Short, human-readable summary of the problem type.',
      example: 'Not Found',
    },
    status: {
      type: 'integer',
      description: 'HTTP status code for this occurrence.',
      example: 404,
    },
    detail: {
      type: 'string',
      description: 'Human-readable explanation specific to this occurrence.',
    },
    instance: {
      type: 'string',
      description: 'URI reference that identifies the specific occurrence.',
      example: '/v1/dolares/desconocido',
    },
    code: {
      type: 'string',
      description: 'Machine-readable error code.',
      example: 'not_found',
      enum: ['not_found', 'bad_request', 'method_not_allowed', 'internal_error'],
    },
    hint: {
      type: 'string',
      description: 'Actionable next step for agents or clients.',
    },
  },
}

const ERROR_RESPONSES = {
  404: {
    description: 'Resource not found (unknown path or casa/moneda).',
    content: {
      'application/problem+json': {
        schema: { $ref: '#/components/schemas/ProblemDetails' },
      },
      'application/json': {
        schema: { $ref: '#/components/schemas/ProblemDetails' },
      },
    },
  },
  405: {
    description: 'Method not allowed. The static API only supports GET (and HEAD).',
    content: {
      'application/problem+json': {
        schema: { $ref: '#/components/schemas/ProblemDetails' },
      },
    },
  },
  500: {
    description: 'Unexpected server or CDN failure.',
    content: {
      'application/problem+json': {
        schema: { $ref: '#/components/schemas/ProblemDetails' },
      },
    },
  },
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value))
}

function resolveRef(spec, ref) {
  if (!ref?.startsWith('#/'))
    return null
  const parts = ref.slice(2).split('/')
  let cur = spec
  for (const part of parts) {
    cur = cur?.[part]
    if (cur == null)
      return null
  }
  return deepClone(cur)
}

function inlineSchema(spec, schema) {
  if (!schema || typeof schema !== 'object')
    return schema

  if (schema.$ref) {
    const resolved = resolveRef(spec, schema.$ref)
    if (!resolved)
      return schema
    const { title, ...rest } = resolved
    return inlineSchema(spec, {
      ...rest,
      title: title || rest.title,
    })
  }

  if (schema.type === 'array' && schema.items)
    return { ...schema, items: inlineSchema(spec, schema.items) }

  if (schema.properties) {
    const properties = {}
    for (const [key, value] of Object.entries(schema.properties))
      properties[key] = inlineSchema(spec, value)
    return { ...schema, properties }
  }

  return schema
}

function enrichSchemaDescriptions(schema) {
  if (!schema || typeof schema !== 'object')
    return schema

  if (schema.type === 'array' && schema.items)
    return { ...schema, items: enrichSchemaDescriptions(schema.items) }

  if (!schema.properties)
    return schema

  const hints = {
    compra: 'Precio de compra (puede ser null si la fuente no lo publica).',
    venta: 'Precio de venta.',
    promedio: 'Promedio publicado por la fuente cuando no hay compra/venta separadas.',
    casa: 'Identificador de la casa o mercado (ej. oficial, blue, paralelo).',
    nombre: 'Nombre legible de la cotización.',
    moneda: 'Código de moneda cotizada (ISO-like, ej. USD, EUR).',
    fechaActualizacion: 'Momento de la última actualización conocida (ISO-8601).',
    variacion: 'Variación porcentual o absoluta publicada por la fuente.',
    fuente: 'Fuente de la cotización cuando aplica.',
    estado: 'Estado operativo del servicio.',
    aleatorio: 'Valor de verificación de disponibilidad.',
  }

  const properties = {}
  for (const [key, value] of Object.entries(schema.properties)) {
    const next = { ...value }
    if (!next.description && hints[key])
      next.description = hints[key]
    if (key === 'fechaActualizacion' && next.type === 'string' && !next.format)
      next.format = 'date-time'
    if ((key === 'compra' || key === 'venta' || key === 'promedio' || key === 'variacion') && next.type === 'number')
      next.nullable = true
    properties[key] = next
  }
  return { ...schema, properties }
}

function enrichOperation(spec, op) {
  if (!op || typeof op !== 'object')
    return op

  const responses = { ...(op.responses || {}) }
  const ok = responses['200']
  if (ok?.content?.['application/json']?.schema) {
    const inlined = enrichSchemaDescriptions(inlineSchema(spec, ok.content['application/json'].schema))
    responses['200'] = {
      ...ok,
      content: {
        ...ok.content,
        'application/json': {
          ...ok.content['application/json'],
          schema: inlined,
        },
      },
    }
  }

  // Solo documentamos 200; no inyectamos ni conservamos respuestas de error.
  for (const code of Object.keys(responses)) {
    if (code !== '200')
      delete responses[code]
  }

  const parameters = (op.parameters || []).map((param) => {
    if (!param?.schema)
      return param
    const schema = { ...param.schema }
    if (param.name === 'fecha' && schema.type === 'string') {
      schema.description = schema.description || 'Fecha en formato YYYY/MM/DD o YYYY-MM-DD según el path documentado.'
      if (!schema.pattern)
        schema.pattern = '^\\d{4}[-/]\\d{2}[-/]\\d{2}$'
    }
    return { ...param, schema, description: param.description || `Parámetro ${param.name}.` }
  })

  return {
    ...op,
    description: op.description || op.summary || `Operación ${op.operationId}`,
    responses,
    ...(parameters.length ? { parameters } : {}),
  }
}

function enrichSpec(spec) {
  const next = deepClone(spec)
  next.components = next.components || {}
  next.components.schemas = {
    ...(next.components.schemas || {}),
    ProblemDetails: deepClone(PROBLEM),
  }

  // Enrich named schemas in components too (for humans / codegen).
  for (const [name, schema] of Object.entries(next.components.schemas)) {
    if (name === 'ProblemDetails')
      continue
    next.components.schemas[name] = enrichSchemaDescriptions(schema)
  }

  next.info = {
    ...next.info,
    contact: {
      name: 'DolarApi',
      url: 'https://dolarapi.com/docs/contact.html',
      email: 'hi@enzonotario.me',
    },
    license: {
      name: 'MIT (código); ver uso de datos',
      url: 'https://dolarapi.com/docs/uso.html',
    },
    termsOfService: 'https://dolarapi.com/docs/uso.html',
  }

  const versioningNote = '\n\n## Versionado y errores\n'
    + 'La API pública usa versionado en la URL (`/v1/...`). Los errores siguen RFC 9457 (`application/problem+json`) con `code`, `title`, `detail` y `hint`. '
    + 'Política de deprecación: https://dolarapi.com/docs/deprecation.html'

  if (typeof next.info.description === 'string' && !next.info.description.includes('deprecation.html'))
    next.info.description = `${next.info.description}${versioningNote}`

  for (const [path, item] of Object.entries(next.paths || {})) {
    if (!item || typeof item !== 'object')
      continue
    for (const method of Object.keys(item)) {
      if (!['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(method))
        continue
      item[method] = enrichOperation(next, item[method])
    }
    next.paths[path] = item
  }

  return next
}

function listOpenApiFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory())
      out.push(...listOpenApiFiles(full))
    else if (name === 'openapi.json')
      out.push(full)
  }
  return out
}

const files = listOpenApiFiles(publicDir)
for (const file of files) {
  const before = JSON.parse(readFileSync(file, 'utf8'))
  const after = enrichSpec(before)
  writeFileSync(file, `${JSON.stringify(after, null, 2)}\n`)
  console.log('enriched', file.replace(`${root}/`, ''))
}

console.log(`Done: ${files.length} OpenAPI files`)
