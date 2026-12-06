import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  camposAtipicos,
  confirmacionesAtipicas,
  esValorAtipico,
  maxVariacionPorcentual,
  registrarAtipica,
} from '@/utils/valores.js'

const VARIABLES = [
  'DOLARAPI_MAX_VARIACION_PORCENTUAL',
  'DOLARAPI_CONFIRMACIONES_ATIPICAS',
]
const entornoOriginal = {}

beforeEach(() => {
  for (const variable of VARIABLES) {
    entornoOriginal[variable] = process.env[variable]
    delete process.env[variable]
  }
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

describe('valores atípicos', () => {
  it('marca como atípico el valor 863863863 del issue #47', () => {
    const anterior = {
      compra: 863.86,
      venta: 866.86,
      ultimoCierre: 865.88865,
    }
    const nueva = {
      compra: 863863863,
      venta: 866866866,
      ultimoCierre: 865.88865,
    }

    expect(camposAtipicos(nueva, anterior)).toEqual(['compra', 'venta'])
  })

  it('acepta una variación normal', () => {
    const anterior = {
      compra: 1032.28,
      venta: 1034.08,
      ultimoCierre: 1029.47,
    }
    const nueva = {
      compra: 1035.11,
      venta: 1036.92,
      ultimoCierre: 1032.28,
    }

    expect(camposAtipicos(nueva, anterior)).toEqual([])
  })

  it('acepta cualquier valor si no hay un valor anterior válido', () => {
    expect(esValorAtipico(863863863, undefined)).toBe(false)
    expect(esValorAtipico(863863863, null)).toBe(false)
  })

  it('marca como atípicos los valores no numéricos o no positivos', () => {
    expect(esValorAtipico(Number.NaN, 100)).toBe(true)
    expect(esValorAtipico(0, 100)).toBe(true)
    expect(esValorAtipico(-1, 100)).toBe(true)
  })

  it('respeta el porcentaje configurado por variable de entorno', () => {
    process.env.DOLARAPI_MAX_VARIACION_PORCENTUAL = '5'

    expect(maxVariacionPorcentual()).toBe(5)
    expect(esValorAtipico(106, 100)).toBe(true)
    expect(esValorAtipico(103, 100)).toBe(false)
  })
})

describe('registrarAtipica', () => {
  const nueva = { compra: 971.2, venta: 974.1, ultimoCierre: 865.9 }
  const campos = ['compra', 'venta']

  it('confirma tras repetirse la cantidad configurada de veces', () => {
    let pendiente
    const resultados = []
    for (let i = 0; i < 3; i++) {
      const resultado = registrarAtipica(pendiente, nueva, campos, 3)
      pendiente = resultado.pendiente
      resultados.push(resultado.confirmada)
    }

    expect(resultados).toEqual([false, false, true])
    expect(pendiente.repeticiones).toBe(3)
  })

  it('reinicia el conteo si el valor atípico cambia', () => {
    const { pendiente } = registrarAtipica(undefined, nueva, campos, 3)
    const distinta = { ...nueva, compra: 863863863 }

    expect(registrarAtipica(pendiente, distinta, campos, 3).pendiente.repeticiones).toBe(1)
  })

  it('reinicia el conteo si cambian los campos atípicos', () => {
    const { pendiente } = registrarAtipica(undefined, nueva, campos, 3)

    expect(registrarAtipica(pendiente, nueva, ['compra'], 3).pendiente.repeticiones).toBe(1)
  })

  it('usa 3 confirmaciones por defecto y respeta la variable de entorno', () => {
    expect(confirmacionesAtipicas()).toBe(3)

    process.env.DOLARAPI_CONFIRMACIONES_ATIPICAS = '5'
    expect(confirmacionesAtipicas()).toBe(5)

    process.env.DOLARAPI_CONFIRMACIONES_ATIPICAS = '0'
    expect(confirmacionesAtipicas()).toBe(3)
  })

  it('no cuenta una referencia pendiente inválida como repetición', () => {
    const invalida = { compra: 0, venta: 974.1, ultimoCierre: 865.9 }
    const valida = { compra: 1000, venta: 974.1, ultimoCierre: 865.9 }

    const { pendiente } = registrarAtipica(undefined, invalida, campos, 3)
    const siguiente = registrarAtipica(pendiente, valida, campos, 3)

    expect(siguiente.pendiente.repeticiones).toBe(1)
    expect(siguiente.confirmada).toBe(false)
  })

  it('no confirma valores inválidos aunque el umbral sea uno', () => {
    const invalida = { compra: 0, venta: -1, ultimoCierre: 865.9 }

    expect(registrarAtipica(undefined, invalida, campos, 1)).toMatchObject({
      confirmada: false,
      pendiente: { repeticiones: 1 },
    })
  })
})
