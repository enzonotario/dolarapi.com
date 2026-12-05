import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Cloudflare Pages middleware source', () => {
  it('negoocia markdown en /docs y errores JSON/Markdown en 404', () => {
    const src = readFileSync(join(process.cwd(), 'functions/_middleware.js'), 'utf8')
    expect(src).toContain('prefersMarkdown')
    expect(src).toContain('/docs/index.md')
    expect(src).toContain('buildJsonError')
    expect(src).toContain('buildMarkdownError')
    expect(src).toContain('application/problem+json')
    expect(src).toContain('Vary')
  })
})
