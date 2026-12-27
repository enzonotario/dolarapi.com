import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { grupo } from '@/log.js'
import {
  debeEjecutarFirecrawlAhora,
  registrarRegionFallida,
  scrapearConFirecrawl,
} from '@/utils/firecrawl.js'

describe('firecrawl.js', () => {
  it('debeEjecutarFirecrawlAhora retorna true a las 12 y 20 UTC y false en otras horas', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2025-01-15T12:00:00.000Z'))
    expect(debeEjecutarFirecrawlAhora()).toBe(true)
    vi.setSystemTime(new Date('2025-01-15T20:00:00.000Z'))
    expect(debeEjecutarFirecrawlAhora()).toBe(true)
    vi.setSystemTime(new Date('2025-01-15T14:00:00.000Z'))
    expect(debeEjecutarFirecrawlAhora()).toBe(false)
    vi.useRealTimers()
  })

  it('scrapea una URL con Firecrawl y retorna JSON estructurado', {
    timeout: 60000,
  }, async () => {
    const log = grupo({ test: 'firecrawl.test.js' })
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          json: {
            compra: 5.5,
            venda: 5.6,
            fechoAnterior: 5.4,
            dataAtualizacao: '2025-01-15T12:00:00.000Z',
          },
        },
      }),
    })

    const url = 'https://es.investing.com/currencies/usd-brl'

    const resultado = await scrapearConFirecrawl(log, {
      url,
      prompt: 'Extrae los valores de compra (bid), venta (ask), cierre anterior (prevClose) y fecha de actualización de la cotización de la moneda.',
      schema: {
        compra: {
          type: 'number',
          description: 'Valor de compra (bid) de la moneda',
        },
        venda: {
          type: 'number',
          description: 'Valor de venta (ask) de la moneda',
        },
        fechoAnterior: {
          type: 'number',
          description: 'Valor de cierre anterior (prevClose) de la moneda',
        },
        dataAtualizacao: {
          type: 'string',
          description: 'Fecha y hora de actualización en formato ISO 8601',
        },
      },
      required: ['compra', 'venda', 'fechoAnterior', 'dataAtualizacao'],
    })

    expect(resultado).toBeTypeOf('object')
    expect(resultado.compra).toBeTypeOf('number')
    expect(resultado.venda).toBeTypeOf('number')
    expect(resultado.fechoAnterior).toBeTypeOf('number')
    expect(resultado.dataAtualizacao).toBeTypeOf('string')
    expect(resultado.compra).toBe(5.5)
    expect(resultado.venda).toBe(5.6)
    expect(resultado.fechoAnterior).toBe(5.4)
    globalThis.fetch = fetchOriginal
  })

  it('lanza error cuando la URL es inválida', {
    timeout: 60000,
  }, async () => {
    const log = grupo({ test: 'firecrawl.test.js' })
    const fetchOriginal = globalThis.fetch
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => 'Not Found',
    })

    const url = 'https://example.invalid/page-that-does-not-exist'

    await expect(async () => {
      await scrapearConFirecrawl(log, {
        url,
        prompt: 'Extrae cualquier dato',
        schema: {
          dato: {
            type: 'string',
            description: 'Un dato cualquiera',
          },
        },
        required: ['dato'],
      })
    }).rejects.toThrow()
    globalThis.fetch = fetchOriginal
  })
})

describe('reintentos de scrapearConFirecrawl', () => {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const configuracion = { url: 'https://es.investing.com/currencies/clp-cop' }
  const fetchMock = vi.fn()

  const exito = () => Response.json({ success: true, data: { json: { compra: '3,3544' } } })
  const falla = (status, headers) => new Response('error', { status, headers })
  const esperas = () => log.warn.mock.calls.map(([{ status, esperaMs }]) => [status, esperaMs])

  beforeEach(() => {
    vi.clearAllMocks()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-27T12:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('reintenta tras un 429 y devuelve los datos', async () => {
    fetchMock.mockResolvedValueOnce(falla(429)).mockResolvedValueOnce(exito())

    const resultado = scrapearConFirecrawl(log, configuracion)

    await vi.advanceTimersByTimeAsync(14_999)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1)
    expect(await resultado).toEqual({ compra: '3,3544' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(esperas()).toEqual([[429, 15_000]])
  })

  it('falla tras agotar los tres reintentos', async () => {
    for (const status of [429, 502, 503, 504]) {
      fetchMock.mockResolvedValueOnce(falla(status))
    }

    const resultado = expect(scrapearConFirecrawl(log, configuracion)).rejects.toThrow('504')
    await vi.runAllTimersAsync()
    await resultado

    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(esperas()).toEqual([[429, 15_000], [502, 30_000], [503, 60_000]])
  })

  it.each([
    ['7', 7_000],
    ['600', 60_000],
    ['Sun, 27 Dec 2026 12:00:20 GMT', 20_000],
    ['pronto', 15_000],
    ['-5', 15_000],
  ])('con Retry-After "%s" espera %i ms', async (retryAfter, esperaMs) => {
    fetchMock
      .mockResolvedValueOnce(falla(429, { 'Retry-After': retryAfter }))
      .mockResolvedValueOnce(exito())

    const resultado = scrapearConFirecrawl(log, configuracion)
    await vi.runAllTimersAsync()
    await resultado

    expect(esperas()).toEqual([[429, esperaMs]])
  })

  it.each([401, 500])('no reintenta ante un %i', async (status) => {
    fetchMock.mockResolvedValue(falla(status))

    await expect(scrapearConFirecrawl(log, configuracion)).rejects.toThrow(`${status}`)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(log.warn).not.toHaveBeenCalled()
  })
})

describe('registrarRegionFallida', () => {
  it('emite una anotación y agrega la región a GITHUB_OUTPUT', () => {
    const directorio = fs.mkdtempSync(path.join(os.tmpdir(), 'firecrawl-'))
    const salida = path.join(directorio, 'output')
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('GITHUB_OUTPUT', salida)

    try {
      registrarRegionFallida('cl')
      registrarRegionFallida('co')

      expect(fs.readFileSync(salida, 'utf8')).toBe('firecrawl_fallido_cl=true\nfirecrawl_fallido_co=true\n')
      expect(consola.mock.calls[0][0]).toMatch(/^::error .*región cl /)
    }
    finally {
      vi.unstubAllEnvs()
      consola.mockRestore()
      fs.rmSync(directorio, { recursive: true })
    }
  })
})
