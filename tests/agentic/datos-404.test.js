import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildHtmlError, buildMarkdownError } from '../../lib/agentic/errors.js'

describe('static agentic 404 artifact writers', () => {
  it('genera 404.html y 404.md con links de recuperación (sin depender de dist/)', () => {
    const dir = join(tmpdir(), `dolarapi-agentic-${Date.now()}`)
    mkdirSync(dir, { recursive: true })

    writeFileSync(join(dir, '404.html'), buildHtmlError('/'))
    writeFileSync(join(dir, '404.md'), buildMarkdownError('/'))

    const md = readFileSync(join(dir, '404.md'), 'utf8')
    expect(md.length).toBeGreaterThan(20)
    expect(md).toContain('llms.txt')
    expect(md).toContain('sitemap.xml')

    const html = readFileSync(join(dir, '404.html'), 'utf8')
    expect(html).toContain('<h1>404')
    expect(html).toContain('llms.txt')
  })

  it('public-routes.json incluye catch-all para Pages Functions', () => {
    const routes = JSON.parse(readFileSync(join(process.cwd(), 'public-routes.json'), 'utf8'))
    expect(routes.include).toContain('/*')
  })

  it('homepage source incluye JSON-LD SoftwareApplication', () => {
    const src = readFileSync(join(process.cwd(), 'docs/index.md'), 'utf8')
    expect(src).toContain('application/ld+json')
    expect(src).toContain('SoftwareApplication')
    expect(src).toContain('DolarApi.com')
  })
})
