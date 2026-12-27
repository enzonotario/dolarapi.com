import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  extraerBr: vi.fn(),
  extraerCl: vi.fn(),
  extraerCo: vi.fn(),
  registrarRegionFallida: vi.fn(),
}))

vi.mock('@/br/investing.extractor.br.js', () => ({ default: mocks.extraerBr }))
vi.mock('@/cl/investing.extractor.cl.js', () => ({ default: mocks.extraerCl }))
vi.mock('@/co/investing.extractor.co.js', () => ({ default: mocks.extraerCo }))
vi.mock('@/co/trm.extractor.co.js', () => ({ default: vi.fn() }))
vi.mock('@/br/db.br.js', () => ({ guardarCotizacionesBr: vi.fn() }))
vi.mock('@/co/db.co.js', () => ({ guardarCotizacionesCo: vi.fn() }))

vi.mock('@/utils/firecrawl.js', async importOriginal => ({
  ...await importOriginal(),
  registrarRegionFallida: mocks.registrarRegionFallida,
}))

vi.mock('@/utils/rutas.js', () => ({
  leerRutaRegion: vi.fn().mockResolvedValue([]),
  escribirRutaRegion: vi.fn(),
  leerEstadoRegion: vi.fn().mockReturnValue(null),
  escribirEstadoRegion: vi.fn(),
}))

/* eslint-disable import/first */
import cronBr from '@/br/cron.br.js'
import cronCl from '@/cl/cron.cl.js'
import cronCo from '@/co/cron.co.js'
/* eslint-enable import/first */

describe.each([
  ['br', cronBr, mocks.extraerBr, { moeda: 'USD', compra: 5.5, venda: 5.6 }],
  ['cl', cronCl, mocks.extraerCl, { moneda: 'USD', compra: 863, venta: 866 }],
  ['co', cronCo, mocks.extraerCo, { moneda: 'USD', compra: 3399, venta: 3402 }],
])('visibilidad de fallas de Firecrawl en %s', (region, cron, extraer, cotizacion) => {
  beforeEach(() => {
    mocks.registrarRegionFallida.mockClear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-27T12:07:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('registra la región si correspondía extraer y no obtuvo cotizaciones', async () => {
    extraer.mockResolvedValue([])
    await cron()
    expect(mocks.registrarRegionFallida.mock.calls).toEqual([[region]])
  })

  it('registra la región si el extractor lanza un error', async () => {
    extraer.mockRejectedValue(new Error('falla'))
    await cron()
    expect(mocks.registrarRegionFallida.mock.calls).toEqual([[region]])
  })

  it('no registra la región si obtuvo alguna cotización', async () => {
    extraer.mockResolvedValue([cotizacion])
    await cron()
    expect(mocks.registrarRegionFallida).not.toHaveBeenCalled()
  })

  it('no registra la región fuera del horario de extracción', async () => {
    vi.setSystemTime(new Date('2026-12-27T14:07:00.000Z'))
    extraer.mockResolvedValue([])
    await cron()
    expect(mocks.registrarRegionFallida).not.toHaveBeenCalled()
  })
})
