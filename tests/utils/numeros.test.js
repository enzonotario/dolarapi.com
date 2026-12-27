import { describe, expect, it } from 'vitest'
import { interpretarDecimalEstricto } from '@/utils/numeros.js'

describe('interpretarDecimalEstricto', () => {
  it.each([
    ['3,3544', 3.3544],
    ['3.522', 3522],
    ['3.781,4', 3781.4],
    ['602,34', 602.34],
    ['3522', 3522],
    ['0,602', 0.602],
    [' 2,0889 ', 2.0889],
  ])('interpreta "%s"', (texto, esperado) => {
    expect(interpretarDecimalEstricto(texto)).toBe(esperado)
  })

  it.each([
    '3.3544',
    '602.34',
    '0.602',
    '3,781.4',
    '1.23.456',
    '-3,5',
    'N/D',
    '',
    null,
    undefined,
    3354.4,
  ])('rechaza %j', (valor) => {
    expect(interpretarDecimalEstricto(valor)).toBeNaN()
  })
})
