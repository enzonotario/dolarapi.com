import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  extraer: vi.fn(),
  leerRutaRegion: vi.fn(),
  escribirRutaRegion: vi.fn(),
  estado: {},
}))

vi.mock('@/cl/investing.extractor.cl.js', () => ({
  default: mocks.extraer,
}))

vi.mock('@/utils/rutas.js', () => ({
  leerRutaRegion: mocks.leerRutaRegion,
  escribirRutaRegion: mocks.escribirRutaRegion,
  leerEstadoRegion: (region, nombre) => mocks.estado[`${region}/${nombre}`] ?? null,
  escribirEstadoRegion: (region, nombre, contenido) => {
    mocks.estado[`${region}/${nombre}`] = structuredClone(contenido)
  },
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
  const llamadas = mocks.escribirRutaRegion.mock.calls.filter(
    ([region, ruta]) => region === 'cl' && ruta === '/cotizaciones',
  )
  const llamada = llamadas.at(-1)

  return llamada ? llamada[2] : []
}

const VARIABLES = [
  'DOLARAPI_MAX_VARIACION_PORCENTUAL',
  'DOLARAPI_CONFIRMACIONES_ATIPICAS',
]

describe('cron.cl.js', () => {
  const entornoOriginal = {}

  beforeEach(() => {
    for (const variable of VARIABLES) {
      entornoOriginal[variable] = process.env[variable]
      delete process.env[variable]
    }

    vi.clearAllMocks()
    for (const clave of Object.keys(mocks.estado)) {
      delete mocks.estado[clave]
    }
    mocks.leerRutaRegion.mockResolvedValue(valoresActuales)
    mocks.escribirRutaRegion.mockResolvedValue(true)
  })

  afterEach(() => {
    for (const variable of VARIABLES) {
      if (entornoOriginal[variable] === undefined) {
        delete process.env[variable]
      }
      else {
        process.env[variable] = entornoOriginal[variable]
      }
    }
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

  it('se recupera cuando el valor almacenado es el erróneo', async () => {
    const almacenadoErroneo = [{
      ...valoresActuales[0],
      compra: 971971971,
      venta: 974974974,
    }]
    const correcta = {
      ...cotizacionNormal,
      compra: 971.2,
      venta: 974.1,
      ultimoCierre: 865.9,
    }

    let usd
    for (let ejecucion = 1; ejecucion <= 3; ejecucion++) {
      const almacenado = ejecucion === 1 ? almacenadoErroneo : cotizacionesEscritas()
      mocks.escribirRutaRegion.mockClear()
      mocks.leerRutaRegion.mockResolvedValue(almacenado)
      mocks.extraer.mockResolvedValue([correcta])

      await cron()

      usd = cotizacionesEscritas().find(c => c.moneda === 'USD')

      if (ejecucion < 3) {
        expect(usd.compra).toBe(971971971)
      }
    }

    expect(usd.compra).toBe(971.2)
    expect(usd.venta).toBe(974.1)
    expect(mocks.estado['cl/cotizaciones-atipicas']).toEqual({})
  })

  it('no acepta un pico aislado seguido de un valor normal', async () => {
    mocks.extraer.mockResolvedValue([cotizacionAtipica])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(1)

    mocks.extraer.mockResolvedValue([cotizacionNormal])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas']).toEqual({})

    mocks.escribirRutaRegion.mockClear()
    mocks.extraer.mockResolvedValue([cotizacionAtipica])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(1)

    const usd = cotizacionesEscritas().find(c => c.moneda === 'USD')
    expect(usd.compra).toBe(863.86)
  })

  it('reinicia el contador pendiente si la moneda falta en una ejecución', async () => {
    mocks.extraer.mockResolvedValue([cotizacionAtipica])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(1)

    // Extracción efectiva en la que no viene USD.
    mocks.extraer.mockResolvedValue([{ ...cotizacionNormal, moneda: 'EUR', nombre: 'Euro' }])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD).toBeUndefined()

    mocks.extraer.mockResolvedValue([cotizacionAtipica])
    await cron()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(1)

    mocks.escribirRutaRegion.mockClear()
    mocks.extraer.mockResolvedValue([cotizacionAtipica])
    await cron()

    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(2)
    expect(cotizacionesEscritas().find(c => c.moneda === 'USD').compra).toBe(863.86)
  })

  it('las corridas sin extracción (fuera de horario) no reinician las confirmaciones', async () => {
    const almacenadoErroneo = [{
      ...valoresActuales[0],
      compra: 971971971,
      venta: 974974974,
    }]
    const correcta = {
      ...cotizacionNormal,
      compra: 971.2,
      venta: 974.1,
      ultimoCierre: 865.9,
    }

    mocks.leerRutaRegion.mockResolvedValue(almacenadoErroneo)

    // 12 UTC, horas fuera de horario, 20 UTC, más horas fuera de horario, 12 UTC.
    const corridas = [[correcta], [], [], [correcta], [], [], [correcta]]

    for (const extraccion of corridas) {
      mocks.extraer.mockResolvedValue(extraccion)
      await cron()
    }

    expect(mocks.estado['cl/cotizaciones-atipicas']).toEqual({})
    const usd = cotizacionesEscritas().find(c => c.moneda === 'USD')
    expect(usd.compra).toBe(971.2)
  })

  it('una corrida sin extracción no escribe cotizaciones ni estado', async () => {
    mocks.estado['cl/cotizaciones-atipicas'] = { USD: { valores: { compra: 971.2 }, repeticiones: 2 } }
    mocks.extraer.mockResolvedValue([])

    await cron()

    expect(mocks.escribirRutaRegion).not.toHaveBeenCalled()
    expect(mocks.estado['cl/cotizaciones-atipicas'].USD.repeticiones).toBe(2)
  })

  it.each([1000, 1 / 1000])('nunca acepta un error de escala (x%d) aunque se repita', async (factor) => {
    mocks.extraer.mockResolvedValue([{
      ...cotizacionNormal,
      compra: cotizacionNormal.compra * factor,
      venta: cotizacionNormal.venta * factor,
      ultimoCierre: cotizacionNormal.ultimoCierre * factor,
    }])

    for (let corrida = 1; corrida <= 5; corrida++) {
      await cron()
      expect(cotizacionesEscritas()).toEqual(valoresActuales)
      expect(mocks.estado['cl/cotizaciones-atipicas']).toEqual({})
    }
  })
})
