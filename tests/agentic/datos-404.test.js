import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const staticDir = join(process.cwd(), 'dist/static')

describe('static agentic 404 artifacts', () => {
  it('publica 404.html, 404.md y _routes.json en la raíz estática tras data:copy', () => {
    expect(existsSync(join(staticDir, '404.html'))).toBe(true)
    expect(existsSync(join(staticDir, '404.md'))).toBe(true)
    expect(existsSync(join(staticDir, '_routes.json'))).toBe(true)

    const md = readFileSync(join(staticDir, '404.md'), 'utf8')
    expect(md.length).toBeGreaterThan(20)
    expect(md).toContain('llms.txt')
    expect(md).toContain('sitemap.xml')

    const html = readFileSync(join(staticDir, '404.html'), 'utf8')
    expect(html).toContain('<h1>404')
    expect(html).toContain('llms.txt')

    const routes = JSON.parse(readFileSync(join(staticDir, '_routes.json'), 'utf8'))
    expect(routes.include).toContain('/*')
  })

  it('homepage incluye JSON-LD SoftwareApplication', () => {
    const html = readFileSync(join(staticDir, 'docs/index.html'), 'utf8')
    expect(html).toContain('application/ld+json')
    expect(html).toContain('SoftwareApplication')
    expect(html).toContain('DolarApi.com')
  })
})
