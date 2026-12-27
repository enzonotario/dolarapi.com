import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  extraer: vi.fn(),
  extraerTrm: vi.fn(),
  guardarCotizacionesCo: vi.fn(),
  rutas: {},
  estado: {},
}))

vi.mock('@/co/investing.extractor.co.js', () => ({ default: mocks.extraer }))
vi.mock('@/co/trm.extractor.co.js', () => ({ default: mocks.extraerTrm }))
vi.mock('@/co/db.co.js', () => ({ guardarCotizacionesCo: mocks.guardarCotizacionesCo }))

vi.mock('@/utils/rutas.js', () => ({
  leerRutaRegion: async (region, ruta) => mocks.rutas[`${region}${ruta}`] ?? null,
  escribirRutaRegion: (region, ruta, contenido) => {
    mocks.rutas[`${region}${ruta}`] = structuredClone(contenido)
  },
  leerEstadoRegion: (region, nombre) => mocks.estado[`${region}/${nombre}`] ?? null,
  escribirEstadoRegion: (region, nombre, contenido) => {
    mocks.estado[`${region}/${nombre}`] = structuredClone(contenido)
  },
}))

// eslint-disable-next-line import/first
import cron from '@/co/cron.co.js'

const clp = { moneda: 'CLP', nombre: 'Peso Chileno', compra: 3.3544, venta: 3.3578, ultimoCierre: 3.3535 }
const usd = { moneda: 'USD', nombre: 'Dólar', compra: 3399.24, venta: 3402.74, ultimoCierre: 3402.77 }
const trm = { unidad: 'COP', nombre: 'TRM', valor: 3400, fechaActualizacion: '2026-12-27T00:00:00.000Z' }

const ESTADO = 'co/cotizaciones-atipicas'

function escalar(cotizacion, factor) {
  return {
    ...cotizacion,
    compra: cotizacion.compra * factor,
    venta: cotizacion.venta * factor,
    ultimoCierre: cotizacion.ultimoCierre * factor,
  }
}

const publicada = moneda => mocks.rutas['co/cotizaciones'].find(c => c.moneda === moneda)

describe('cron.co.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('DOLARAPI_MAX_VARIACION_PORCENTUAL', '')
    vi.stubEnv('DOLARAPI_CONFIRMACIONES_ATIPICAS', '')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-27T14:07:00.000Z'))
    mocks.rutas = { 'co/cotizaciones': [usd, clp] }
    mocks.estado = {}
    mocks.extraerTrm.mockResolvedValue(trm)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('descarta una cotización atípica y la acepta tras repetirse', async () => {
    const usdNuevo = escalar(usd, 1.01)
    mocks.extraer.mockResolvedValue([usdNuevo, escalar(clp, 2)])

    await cron()

    expect(publicada('USD')).toEqual(usdNuevo)
    expect(publicada('CLP')).toEqual(clp)
    expect(mocks.estado[ESTADO].CLP.repeticiones).toBe(1)
    expect(mocks.guardarCotizacionesCo).toHaveBeenLastCalledWith([usdNuevo, clp])

    await cron()
    expect(publicada('CLP')).toEqual(clp)

    await cron()
    expect(publicada('CLP')).toEqual(escalar(clp, 2))
    expect(mocks.estado[ESTADO]).toEqual({})
  })

  it.each([
    ['x1000', escalar(clp, 1000)],
    ['/1000', escalar(clp, 1 / 1000)],
    ['x1150', escalar(clp, 1150)],
    ['x1000 solo en ultimoCierre', { ...clp, ultimoCierre: 3353.5 }],
  ])('nunca acepta un error de escala %s aunque se repita', async (_, erronea) => {
    mocks.extraer.mockResolvedValue([erronea])

    for (let corrida = 1; corrida <= 5; corrida++) {
      await cron()
      expect(publicada('CLP')).toEqual(clp)
      expect(mocks.estado[ESTADO]).toEqual({})
    }
  })

  it('sin extracción actualiza la TRM y conserva cotizaciones y estado', async () => {
    const estado = { CLP: { valores: { compra: 6.7 }, repeticiones: 2 } }
    mocks.estado[ESTADO] = estado
    mocks.extraer.mockResolvedValue([])

    await cron()

    expect(mocks.rutas).toEqual({ 'co/cotizaciones': [usd, clp], 'co/trm': trm })
    expect(mocks.estado[ESTADO]).toBe(estado)
    expect(mocks.guardarCotizacionesCo).not.toHaveBeenCalled()
  })

  it('actualiza las cotizaciones aunque falle la TRM', async () => {
    mocks.extraerTrm.mockRejectedValue(new Error('TRM'))
    mocks.extraer.mockResolvedValue([escalar(usd, 1.01)])

    await cron()

    expect(mocks.rutas['co/trm']).toBeUndefined()
    expect(publicada('USD')).toEqual(escalar(usd, 1.01))
  })
})
