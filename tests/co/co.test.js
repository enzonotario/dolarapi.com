import { describe, expect, it, vi } from 'vitest'
import { monedas } from '@/co/constantes.co.js'
import extraer from '@/co/investing.extractor.co.js'
import extraerTrm from '@/co/trm.extractor.co.js'
import { scrapearConFirecrawl } from '@/utils/firecrawl.js'

vi.mock('@/utils/firecrawl.js', () => ({
  debeEjecutarFirecrawlAhora: vi.fn().mockReturnValue(true),
  scrapearConFirecrawl: vi.fn().mockResolvedValue({
    compra: '5,5',
    venta: '5,6',
    ultimoCierre: '5,4',
  }),
}))

describe('investing.extractor.co.js', () => {
  it('extrae cotizaciones de monedas usando Firecrawl', {
    timeout: 180000,
  }, async () => {
    const cotizaciones = await extraer()

    expect(cotizaciones.length).toBe(monedas.length)

    cotizaciones.forEach((cotizacion) => {
      expect(cotizacion).toBeTypeOf('object')
      expect(cotizacion.moneda).toBeTypeOf('string')
      expect(cotizacion.nombre).toBeTypeOf('string')
      expect(cotizacion.compra).toBeTypeOf('number')
      expect(cotizacion.venta).toBeTypeOf('number')
    })
  })

  it('solicita de a una moneda y continúa si una falla', async () => {
    let enCurso = 0
    let maximoEnCurso = 0

    scrapearConFirecrawl.mockImplementation(async (log, { url }) => {
      enCurso++
      maximoEnCurso = Math.max(maximoEnCurso, enCurso)
      await Promise.resolve()
      enCurso--

      if (url.endsWith('/eur-cop')) {
        throw new Error('429')
      }

      return { compra: '3.522', venta: '3.781,4', ultimoCierre: '602,34' }
    })

    const cotizaciones = await extraer()

    expect(maximoEnCurso).toBe(1)
    expect(cotizaciones.map(c => c.moneda)).toEqual(['USD', 'BRL', 'MXN', 'CLP', 'PEN', 'ARS'])
    expect(cotizaciones[0]).toMatchObject({ compra: 3522, venta: 3781.4, ultimoCierre: 602.34 })
  })

  it('pide textos y descarta solo la moneda con algún valor inválido', async () => {
    scrapearConFirecrawl.mockImplementation(async (log, { url, schema }) => {
      expect(Object.values(schema).map(campo => campo.type)).toEqual(['string', 'string', 'string'])

      return {
        compra: '3,3544',
        venta: url.endsWith('/clp-cop') ? '3.3578' : '3,3578',
        ultimoCierre: url.endsWith('/ars-cop') ? '0,00' : '3,3535',
      }
    })

    const cotizaciones = await extraer()

    expect(cotizaciones.map(c => c.moneda)).toEqual(['USD', 'EUR', 'BRL', 'MXN', 'PEN'])
    expect(cotizaciones[0]).toMatchObject({ compra: 3.3544, venta: 3.3578, ultimoCierre: 3.3535 })
  })
})

describe('trm.extractor.co.js', () => {
  it('extrae la TRM oficial de Colombia desde Superfinanciera', {
    timeout: 30000,
  }, async () => {
    const trm = await extraerTrm()

    console.log({ trm })

    expect(trm).toBeTypeOf('object')
    expect(trm.unidad).toBe('COP')
    expect(trm.nombre).toBe('TRM')
    expect(trm.valor).toBeTypeOf('number')
    expect(trm.valor).toBeGreaterThan(0)
    expect(trm.fechaActualizacion).toBeTypeOf('string')
    expect(trm.fechaActualizacion).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })
})
