import { describe, expect, it } from 'vitest'
import {
  buildHtmlError,
  buildJsonError,
  buildMarkdownError,
  DOCS_HOME,
  LLMS_TXT,
  OPENAPI,
  SITEMAP,
} from '../../lib/agentic/errors.js'

describe('buildJsonError', () => {
  it('incluye código, mensaje e hint accionable', () => {
    const error = buildJsonError('/v1/no-existe')
    expect(error.status).toBe(404)
    expect(error.code).toBe('not_found')
    expect(error.instance).toBe('/v1/no-existe')
    expect(error.detail.length).toBeGreaterThan(20)
    expect(error.hint).toContain(OPENAPI)
    expect(error.hint).toContain(LLMS_TXT)
  })
})

describe('buildMarkdownError', () => {
  it('tiene cuerpo markdown con links a docs / llms / sitemap', () => {
    const body = buildMarkdownError('/__ora-404-probe')
    expect(body.length).toBeGreaterThan(20)
    expect(body).toContain('# 404')
    expect(body).toContain(DOCS_HOME)
    expect(body).toContain(LLMS_TXT)
    expect(body).toContain(SITEMAP)
  })
})

describe('buildHtmlError', () => {
  it('incluye h1 y links de recuperación', () => {
    const html = buildHtmlError('/missing')
    expect(html).toContain('<h1>404')
    expect(html).toContain(LLMS_TXT)
    expect(html).toContain('/missing')
  })
})
