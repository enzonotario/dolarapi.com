import { afterEach, describe, expect, it, vi } from 'vitest'
import { interpretarFecha } from '@/ar/extractores/ambito/interpretarFecha.js'

describe('interpretarFecha', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each(['UTC', 'America/Argentina/Buenos_Aires', 'Asia/Tokyo'])(
    'interpreta la hora de Argentina con el servidor en %s',
    (zona) => {
      vi.stubEnv('TZ', zona)

      expect(interpretarFecha('28/12/2026 - 14:05').toISOString()).toBe('2026-12-28T17:05:00.000Z')
      expect(interpretarFecha('31/12/2026 - 22:30').toISOString()).toBe('2027-01-01T01:30:00.000Z')
    },
  )

  it('devuelve una fecha inválida si falta el valor', () => {
    expect(interpretarFecha(undefined).getTime()).toBeNaN()
  })
})
