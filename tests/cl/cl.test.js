import { describe, expect, it, vi } from 'vitest'
import extraer from '@/cl/investing.extractor.cl.js'
import { scrapearConFirecrawl } from '@/utils/firecrawl.js'

vi.mock('@/utils/firecrawl.js', () => ({
  debeEjecutarFirecrawlAhora: vi.fn().mockReturnValue(true),
  scrapearConFirecrawl: vi.fn().mockResolvedValue({
    compra: '5,5',
    venta: '5,6',
    ultimoCierre: '5,4',
  }),
}))

describe('extraer cotizaciones', () => {
  it('extraer cotizaciones de un texto', async () => {
    const cotizaciones = await extraer()

    expect(Array.isArray(cotizaciones)).toBe(true)

    if (cotizaciones.length > 0) {
      cotizaciones.forEach((cotizacion) => {
        expect(cotizacion).toBeTypeOf('object')
        expect(cotizacion.moneda).toBeTypeOf('string')
        expect(cotizacion.nombre).toBeTypeOf('string')
        expect(cotizacion.compra).toBeTypeOf('number')
        expect(cotizacion.venta).toBeTypeOf('number')
        expect(cotizacion.ultimoCierre).toBeTypeOf('number')
      })
    }
  }, {
    timeout: 30000,
  })

  it('solicita de a una moneda y continúa si una falla', async () => {
    let enCurso = 0
    let maximoEnCurso = 0

    scrapearConFirecrawl.mockImplementation(async (log, { url }) => {
      enCurso++
      maximoEnCurso = Math.max(maximoEnCurso, enCurso)
      await Promise.resolve()
      enCurso--

      if (url.endsWith('/usd-clp')) {
        throw new Error('429')
      }

      return { compra: '0,003474', venta: '1.012,93', ultimoCierre: '179,618' }
    })

    const cotizaciones = await extraer()

    expect(maximoEnCurso).toBe(1)
    expect(cotizaciones.map(c => c.moneda).sort()).toEqual(['ARS', 'BRL', 'EUR', 'UYU'])
    expect(cotizaciones[0]).toMatchObject({ compra: 0.003474, venta: 1012.93, ultimoCierre: 179.618 })
  })

  it('pide textos y descarta solo la moneda con algún valor inválido', async () => {
    scrapearConFirecrawl.mockImplementation(async (log, { url, schema }) => {
      expect(Object.values(schema).map(campo => campo.type)).toEqual(['string', 'string', 'string'])

      return {
        compra: '179,305',
        venta: url.endsWith('/brl-clp') ? '179.46' : '179,464',
        ultimoCierre: url.endsWith('/eur-clp') ? '0,00' : '179,618',
      }
    })

    const cotizaciones = await extraer()

    expect(cotizaciones.map(c => c.moneda).sort()).toEqual(['ARS', 'USD', 'UYU'])
  })
})
