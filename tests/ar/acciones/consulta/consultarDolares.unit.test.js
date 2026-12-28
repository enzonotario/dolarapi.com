import { describe, expect, it, vi } from 'vitest'
import {
  calcularDolarTarjeta,
  dolarOficialDesdeBna,
  reemplazarDolaresInvalidos,
  tieneDiferenciaValida,
} from '@/ar/acciones/consulta/consultarDolares.js'

describe('consultarDolares', () => {
  it('usa el dólar BNA de ámbito como oficial', () => {
    const oficial = dolarOficialDesdeBna([
      {
        moneda: 'USD',
        casa: 'oficial',
        nombre: 'Oficial',
        compra: 1434.94,
        venta: 1486.5,
        fechaActualizacion: new Date('2026-06-23T11:48:00.000Z'),
      },
      {
        moneda: 'USD',
        casa: 'bna',
        nombre: 'BNA',
        compra: 1440,
        venta: 1490,
        fechaActualizacion: new Date('2026-06-23T13:05:00.000Z'),
      },
    ])

    expect(oficial).toBeDefined()
    expect(oficial.casa).toBe('oficial')
    expect(oficial.nombre).toBe('Oficial')
    expect(oficial.compra).toBe(1440)
    expect(oficial.venta).toBe(1490)
    expect(oficial.fechaActualizacion).toEqual(
      new Date('2026-06-23T13:05:00.000Z'),
    )
  })

  it('calcula el dólar tarjeta a partir del BNA', () => {
    const oficial = dolarOficialDesdeBna([
      {
        moneda: 'USD',
        casa: 'bna',
        nombre: 'BNA',
        compra: 1000,
        venta: 1100,
        fechaActualizacion: new Date('2026-06-23T13:05:00.000Z'),
      },
    ])

    const tarjeta = calcularDolarTarjeta(oficial)

    expect(tarjeta.casa).toBe('tarjeta')
    expect(tarjeta.compra).toBe(1300)
    expect(tarjeta.venta).toBe(1430)
  })
})

describe('control de diferencia entre compra y venta', () => {
  const dolar = (casa, compra, venta) => ({
    moneda: 'USD',
    casa,
    nombre: casa,
    compra,
    venta,
    fechaActualizacion: '2026-12-27T18:05:00.000Z',
  })

  const reemplazar = (dolares, dolaresAmbito) => {
    const log = { warn: vi.fn() }
    return { log, resultado: reemplazarDolaresInvalidos({ log, dolares, dolaresAmbito }) }
  }

  it.each([
    [1000, 1000, true],
    [1000, 1050, true],
    [1000, 1050.01, false],
    [1597, 1928.8, false],
    [1000, 999, false],
    [0, 1000, false],
    [null, 1000, false],
    [1000, undefined, false],
    [Number.NaN, 1000, false],
  ])('compra %s y venta %s: %s', (compra, venta, esperado) => {
    expect(tieneDiferenciaValida({ compra, venta })).toBe(esperado)
  })

  it.each(['bolsa', 'contadoconliqui'])('reemplaza %s por el valor de Ámbito', (casa) => {
    const ambito = dolar(casa, 1664.79, 1664.79)

    const { log, resultado } = reemplazar(
      [dolar(casa, 1597, 1928.8)],
      [{ ...ambito, variacion: 0 }],
    )

    expect(resultado).toEqual([ambito])
    expect(log.warn).toHaveBeenCalledOnce()
  })

  it('conserva los valores válidos de DolarHoy', () => {
    const dolares = [dolar('bolsa', 1660, 1670)]

    const { log, resultado } = reemplazar(dolares, [dolar('bolsa', 1664.79, 1664.79)])

    expect(resultado).toEqual(dolares)
    expect(log.warn).not.toHaveBeenCalled()
  })

  it('no controla las demás casas', () => {
    const dolares = [dolar('blue', 1000, 1200)]

    expect(reemplazar(dolares, [dolar('blue', 1100, 1100)]).resultado).toEqual(dolares)
  })

  it.each([
    ['no responde', undefined],
    ['no tiene compra', [dolar('bolsa', null, 1664.79)]],
  ])('omite el dólar si Ámbito %s', (_, dolaresAmbito) => {
    expect(reemplazar([dolar('bolsa', 1597, 1928.8)], dolaresAmbito).resultado).toEqual([])
  })

  it('acepta que DolarHoy no responda', () => {
    expect(reemplazar(undefined, []).resultado).toEqual([])
  })
})
