import { describe, expect, it } from 'vitest'
import {
  apiProbePaths,
  apiStaticPath,
  docsMarkdownTwin,
  isApiPath,
  isHomepagePath,
  regionFromHost,
} from '../../lib/agentic/paths.js'

describe('paths', () => {
  it('mapea hosts a región', () => {
    expect(regionFromHost('dolarapi.com')).toBe('ar')
    expect(regionFromHost('ve.dolarapi.com')).toBe('ve')
  })

  it('detecta homepage y API', () => {
    expect(isHomepagePath('/')).toBe(true)
    expect(isHomepagePath('/docs/')).toBe(true)
    expect(isApiPath('/v1/dolares')).toBe(true)
    expect(isApiPath('/ar/v1/dolares')).toBe(true)
    expect(isApiPath('/docs/')).toBe(false)
  })

  it('resuelve path estático de API', () => {
    expect(apiStaticPath(new URL('https://dolarapi.com/v1/dolares/oficial'))).toBe(
      '/ar/v1/dolares/oficial',
    )
    expect(apiStaticPath(new URL('https://ve.dolarapi.com/v1/dolares'))).toBe('/ve/v1/dolares')
    expect(apiProbePaths('/ar/v1/dolares')).toContain('/ar/v1/dolares/index.json')
  })

  it('calcula twin markdown de docs', () => {
    expect(docsMarkdownTwin('/docs/')).toBe('/docs/index.md')
    expect(docsMarkdownTwin('/docs/argentina/')).toBe('/docs/argentina.md')
    expect(docsMarkdownTwin('/docs/venezuela/index.html')).toBe('/docs/venezuela.md')
  })
})
