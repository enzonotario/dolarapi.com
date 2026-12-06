import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  extraer: vi.fn(),
  leerRutaRegion: vi.fn(),
  escribirRutaRegion: vi.fn(),
}))

vi.mock('@/cl/investing.extractor.cl.js', () => ({
  default: mocks.extraer,
}))

vi.mock('@/utils/rutas.js', () => ({
  leerRutaRegion: mocks.leerRutaRegion,
  escribirRutaRegion: mocks.escribirRutaRegion,
}))

// eslint-disable-next-line import/first
import cron from '@/cl/cron.cl.js'

const valoresActuales = [{
  moneda: 'USD',
  nombre: 'Dólar',
  compra: 863.86,
  venta: 866.86,
  ultimoCierre: 865.88865,
  fechaActualizacion: '2026-01-25T20:00:00.000Z',
}]

const cotizacionAtipica = {
  moneda: 'USD',
  nombre: 'Dólar',
  compra: 863863863,
  venta: 866866866,
  ultimoCierre: 865.88865,
  fechaActualizacion: '2026-01-26T20:58:14.000Z',
}

const cotizacionNormal = {
  moneda: 'USD',
  nombre: 'Dólar',
  compra: 865.12,
  venta: 868.14,
  ultimoCierre: 863.86,
  fechaActualizacion: '2026-01-27T20:00:00.000Z',
}

function cotizacionesEscritas() {
  const llamada = mocks.escribirRutaRegion.mock.calls.find(
    ([region, ruta]) => region === 'cl' && ruta === '/cotizaciones',
  )

  return llamada ? llamada[2] : []
}

describe('cron.cl.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.leerRutaRegion.mockResolvedValue(valoresActuales)
    mocks.escribirRutaRegion.mockResolvedValue(true)
  })

  it('conserva la cotización anterior ante un valor atípico', async () => {
    mocks.extraer.mockResolvedValue([cotizacionAtipica])

    await cron()

    const usd = cotizacionesEscritas().find(c => c.moneda === 'USD')

    expect(usd.compra).toBe(863.86)
    expect(usd.venta).toBe(866.86)
    expect(usd.fechaActualizacion).toBe('2026-01-25T20:00:00.000Z')
  })

  it('actualiza la cotización cuando la variación es normal', async () => {
    mocks.extraer.mockResolvedValue([cotizacionNormal])

    await cron()

    const usd = cotizacionesEscritas().find(c => c.moneda === 'USD')

    expect(usd.compra).toBe(865.12)
    expect(usd.venta).toBe(868.14)
    expect(usd.fechaActualizacion).toBe('2026-01-27T20:00:00.000Z')
  })
})
