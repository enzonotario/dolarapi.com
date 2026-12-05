import { describe, expect, it } from 'vitest'
import { negotiate, prefersJson, prefersMarkdown } from '../../lib/agentic/accept.js'

describe('negotiate / prefersMarkdown', () => {
  it('sirve markdown cuando Accept pide solo text/markdown', () => {
    expect(prefersMarkdown('text/markdown')).toBe(true)
  })

  it('sirve markdown cuando markdown empatan con html a q=1 (clientes agente)', () => {
    expect(prefersMarkdown('text/markdown, text/html, */*')).toBe(true)
  })

  it('sirve html para Accept de navegador típico', () => {
    expect(
      prefersMarkdown(
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      ),
    ).toBe(false)
  })

  it('sirve html para */* (default)', () => {
    expect(prefersMarkdown('*/*')).toBe(false)
  })

  it('sirve html si markdown tiene q=0', () => {
    expect(prefersMarkdown('text/markdown;q=0, text/html')).toBe(false)
  })

  it('respeta q=0 exacto aunque un comodín tenga q más alto', () => {
    // text/html;q=0 must win specificity over text/*;q=1 → HTML excluded → Markdown
    expect(prefersMarkdown('text/html;q=0, text/*;q=1, text/markdown;q=0.5')).toBe(true)
    expect(negotiate('text/html;q=0, text/*;q=1, text/markdown;q=0.5', ['text/html', 'text/markdown']))
      .toBe('text/markdown')
  })

  it('sin Accept usa el default html', () => {
    expect(prefersMarkdown(null)).toBe(false)
    expect(negotiate(null, ['text/html', 'text/markdown'])).toBe('text/html')
  })
})

describe('prefersJson', () => {
  it('detecta application/json y problem+json', () => {
    expect(prefersJson('application/json')).toBe(true)
    expect(prefersJson('application/problem+json')).toBe(true)
  })

  it('no prefiere json frente a html de navegador', () => {
    expect(prefersJson('text/html,application/xhtml+xml,*/*;q=0.8')).toBe(false)
  })
})
