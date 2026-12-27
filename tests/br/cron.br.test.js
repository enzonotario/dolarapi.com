import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  extraer: vi.fn(),
  guardarCotizacionesBr: vi.fn(),
  rutas: {},
  estado: {},
}))

vi.mock('@/br/investing.extractor.br.js', () => ({ default: mocks.extraer }))
vi.mock('@/br/db.br.js', () => ({ guardarCotizacionesBr: mocks.guardarCotizacionesBr }))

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
import cron from '@/br/cron.br.js'

const usd = { moeda: 'USD', nome: 'Dólar', compra: 5.6487, venda: 5.6497, fechoAnterior: 5.6487, dataAtualizacao: '2026-12-26T12:07:00.000Z' }
const clp = { moeda: 'CLP', nome: 'Peso Chileno', compra: 0.005574, venda: 0.005575, fechoAnterior: 0.005567, dataAtualizacao: '2026-12-26T12:07:00.000Z' }

const ESTADO = 'br/cotizaciones-atipicas'

const publicada = moeda => mocks.rutas['br/cotacoes'].find(c => c.moeda === moeda)

describe('cron.br.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('DOLARAPI_MAX_VARIACION_PORCENTUAL', '')
    vi.stubEnv('DOLARAPI_CONFIRMACIONES_ATIPICAS', '')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-27T14:07:00.000Z'))
    mocks.rutas = { 'br/cotacoes': [usd, clp] }
    mocks.estado = {}
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it.each(['venda', 'fechoAnterior'])('descarta un valor atípico en %s y lo acepta tras repetirse', async (campo) => {
    const usdNuevo = { ...usd, compra: 5.7, dataAtualizacao: '2026-12-27T12:07:00.000Z' }
    const clpAtipica = { ...clp, [campo]: clp[campo] * 2 }
    mocks.extraer.mockResolvedValue([usdNuevo, clpAtipica])

    await cron()

    expect(mocks.rutas).toEqual({
      'br/cotacoes': [usdNuevo, clp],
      'br/cotacoes/usd': usdNuevo,
      'br/cotacoes/clp': clp,
    })
    expect(mocks.estado[ESTADO]).toEqual({
      CLP: { valores: { [campo]: clpAtipica[campo] }, repeticiones: 1 },
    })
    expect(mocks.guardarCotizacionesBr).toHaveBeenLastCalledWith([usdNuevo, clp])

    await cron()
    expect(publicada('CLP')).toEqual(clp)

    await cron()
    expect(publicada('CLP')).toEqual(clpAtipica)
    expect(mocks.estado[ESTADO]).toEqual({})
  })

  it.each([
    ['x1000 en venda', { ...clp, venda: 5.575 }],
    ['/1000 en venda', { ...clp, venda: 0.000005575 }],
    ['x1000 en fechoAnterior', { ...clp, fechoAnterior: 5.567 }],
  ])('nunca acepta un error de escala %s aunque se repita', async (_, erronea) => {
    mocks.extraer.mockResolvedValue([erronea])

    for (let corrida = 1; corrida <= 5; corrida++) {
      await cron()
      expect(publicada('CLP')).toEqual(clp)
      expect(mocks.estado[ESTADO]).toEqual({})
    }
  })

  it.each([
    ['no obtiene cotizaciones', () => mocks.extraer.mockResolvedValue([])],
    ['falla', () => mocks.extraer.mockRejectedValue(new Error('falla'))],
  ])('no escribe cotizaciones, estado ni SQLite si la extracción %s', async (_, preparar) => {
    const estado = { CLP: { valores: { venda: 0.01115 }, repeticiones: 2 } }
    mocks.estado[ESTADO] = estado
    preparar()

    await cron()

    expect(mocks.rutas).toEqual({ 'br/cotacoes': [usd, clp] })
    expect(mocks.estado[ESTADO]).toBe(estado)
    expect(mocks.guardarCotizacionesBr).not.toHaveBeenCalled()
  })
})
