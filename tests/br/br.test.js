import { describe, expect, it, vi } from 'vitest'
import { monedas } from '@/br/constantes.br.js'
import extraer from '@/br/investing.extractor.br.js'
import { scrapearConFirecrawl } from '@/utils/firecrawl.js'

vi.mock('@/utils/firecrawl.js', () => ({
  debeEjecutarFirecrawlAhora: vi.fn().mockReturnValue(true),
  scrapearConFirecrawl: vi.fn().mockResolvedValue({
    compra: '5,5',
    venda: '5,6',
    fechoAnterior: '5,4',
  }),
}))

describe('investing.extractor.br.js', () => {
  it('extrae cotizaciones de monedas usando Firecrawl', {
    timeout: 180000,
  }, async () => {
    const cotizaciones = await extraer()

    expect(cotizaciones.length).toBe(monedas.length - 1)

    cotizaciones.forEach((cotizacion) => {
      expect(cotizacion).toBeTypeOf('object')
      expect(cotizacion.moeda).toBeTypeOf('string')
      expect(cotizacion.nome).toBeTypeOf('string')
      expect(cotizacion.compra).toBeTypeOf('number')
      expect(cotizacion.venda).toBeTypeOf('number')
      expect(cotizacion.fechoAnterior).toBeTypeOf('number')
    })
  })

  it('pide textos y descarta solo la moneda con algún valor inválido, incluido USD', async () => {
    const respuestas = {
      'ars-brl': { compra: '0,003474', venda: '1.012,93', fechoAnterior: '0,003465' },
      'usd-brl': { compra: '5,6487', venda: '5.6497', fechoAnterior: '5,6487' },
      'eur-brl': { compra: '6,0543', venda: '6,0557', fechoAnterior: '6,055' },
      'clp-brl': { compra: '0,005574', venda: '0,00', fechoAnterior: '0,005567' },
    }

    scrapearConFirecrawl.mockImplementation(async (log, { url, schema }) => {
      expect(Object.keys(schema)).toEqual(['compra', 'venda', 'fechoAnterior'])
      expect(Object.values(schema).map(campo => campo.type)).toEqual(['string', 'string', 'string'])

      const respuesta = respuestas[url.split('/').at(-1)]

      if (!respuesta) {
        throw new Error('429')
      }

      return respuesta
    })

    const cotizaciones = await extraer()

    expect(cotizaciones).toEqual([{
      moeda: 'ARS',
      nome: 'Peso Argentino',
      compra: 0.003474,
      venda: 1012.93,
      fechoAnterior: 0.003465,
      dataAtualizacao: expect.any(String),
    }, {
      moeda: 'EUR',
      nome: 'Euro',
      compra: 6.0543,
      venda: 6.0557,
      fechoAnterior: 6.055,
      dataAtualizacao: expect.any(String),
    }])
  })
})
