import { describe, expect, it } from 'vitest'
import handler from '../../api/agent-error.js'

describe('api/agent-error', () => {
  it('respeta q=0 de text/markdown', async () => {
    const res = handler(new Request('https://dolarapi.com/missing', {
      headers: { Accept: 'text/html, text/markdown;q=0' },
    }))
    expect(res.status).toBe(404)
    expect(res.headers.get('Content-Type')).toContain('text/html')
  })

  it('sirve markdown cuando es preferido', async () => {
    const res = handler(new Request('https://dolarapi.com/missing', {
      headers: { Accept: 'text/markdown' },
    }))
    expect(res.headers.get('Content-Type')).toContain('text/markdown')
    expect(await res.text()).toContain('llms.txt')
  })
})
