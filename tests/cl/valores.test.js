import { afterEach, describe, expect, it } from 'vitest'
import {
  camposAtipicos,
  esValorAtipico,
  maxVariacionPorcentual,
} from '@/utils/valores.js'

describe('valores atípicos', () => {
  afterEach(() => {
    delete process.env.DOLARAPI_MAX_VARIACION_PORCENTUAL
  })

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
