import { afterEach, describe, expect, it, vi } from 'vitest'
import extractor from '@/br/yahoo.extractor.br.js'
import { scrapearConFirecrawl } from '@/utils/firecrawl.js'

vi.mock('@/utils/firecrawl.js', () => ({
  debeEjecutarFirecrawlAhora: vi.fn().mockReturnValue(true),
  scrapearConFirecrawl: vi.fn().mockResolvedValue({
    compra: '5,5',
    venda: '5,6',
    fechoAnterior: '5,4',
  }),
}))

describe('yahoo.extractor.br.js', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('extrae USD/BRL desde Investing.com usando Firecrawl', {
    timeout: 60000,
  }, async () => {
    const dato = await extractor()

    expect(dato).toBeTypeOf('object')
    expect(dato.moeda).toBe('USD')
    expect(dato.nome).toBeTypeOf('string')
    expect(dato.compra).toBeTypeOf('number')
    expect(dato.venda).toBeTypeOf('number')
    expect(dato.fechoAnterior).toBeTypeOf('number')
    expect(typeof dato.dataAtualizacao).toBe('string')
    expect(dato.compra).toBeGreaterThan(0)
    expect(dato.venda).toBeGreaterThan(0)
    expect(dato.fechoAnterior).toBeGreaterThan(0)
  })

  it('usa la fecha de extracción y no la pide ni la toma de la respuesta', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-27T12:07:00.000Z'))
    scrapearConFirecrawl.mockClear()
    scrapearConFirecrawl.mockResolvedValueOnce({
      compra: '5,6487',
      venda: '5,6497',
      fechoAnterior: '5,6487',
      dataAtualizacao: '2023-12-24T00:00:00.000Z',
    })

    expect(await extractor()).toEqual({
      moeda: 'USD',
      nome: 'Dólar',
      compra: 5.6487,
      venda: 5.6497,
      fechoAnterior: 5.6487,
      dataAtualizacao: '2026-12-27T12:07:00.000Z',
    })

    const { schema, required } = scrapearConFirecrawl.mock.calls[0][1]
    expect(Object.keys(schema)).toEqual(['compra', 'venda', 'fechoAnterior'])
    expect(required).toEqual(['compra', 'venda', 'fechoAnterior'])
  })
})
