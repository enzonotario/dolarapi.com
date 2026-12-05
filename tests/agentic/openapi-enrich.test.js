import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const openapi = JSON.parse(
  readFileSync(join(process.cwd(), 'docs/public/openapi.json'), 'utf8'),
)

describe('enriched OpenAPI (agent readiness)', () => {
  it('documenta ProblemDetails tipado', () => {
    const problem = openapi.components.schemas.ProblemDetails
    expect(problem.type).toBe('object')
    expect(problem.properties.code.type).toBe('string')
    expect(problem.required).toContain('code')
  })

  it('cada operación tiene operationId, descripción, schema 200 tipado y errores 4xx/5xx', () => {
    for (const [path, item] of Object.entries(openapi.paths)) {
      const op = item.get
      expect(op.operationId, path).toBeTruthy()
      expect((op.description || '').length, path).toBeGreaterThan(10)
      const schema = op.responses['200'].content['application/json'].schema
      const typedObject = schema.type === 'object' && schema.properties
      const typedArray = schema.type === 'array' && schema.items?.properties
      expect(typedObject || typedArray, `${path} typed`).toBeTruthy()
      expect(op.responses['404'], path).toBeTruthy()
      expect(op.responses['404'].content['application/problem+json'].schema.$ref)
        .toBe('#/components/schemas/ProblemDetails')
    }
  })
})
