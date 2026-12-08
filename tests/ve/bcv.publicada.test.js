import Database from 'better-sqlite3'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  obtenerCotizacionUltima,
  obtenerCotizacionVigente,
} from '@/ve/cron.ve.js'

vi.mock('@/log.js', () => ({
  grupo: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
  logError: vi.fn(),
  log: vi.fn(),
}))

const COLUMNAS = `(
  moneda TEXT,
  fuente TEXT,
  nombre TEXT,
  compra REAL,
  venta REAL,
  promedio REAL,
  fechaActualizacion TEXT,
  PRIMARY KEY (moneda, fuente, fechaActualizacion)
)`

function crearDb() {
  const db = new Database(':memory:')
  db.exec(`CREATE TABLE cotizaciones ${COLUMNAS}`)
  return db
}

function insertarCotizacion(db, cotizacion) {
  db.prepare(`
    INSERT INTO cotizaciones
      (moneda, fuente, nombre, compra, venta, promedio, fechaActualizacion)
    VALUES
      (@moneda, @fuente, @nombre, @compra, @venta, @promedio, @fechaActualizacion)
  `).run(cotizacion)
}

describe('obtenerCotizacionVigente / obtenerCotizacionUltima', () => {
  let db

  afterEach(() => {
    db?.close()
    vi.useRealTimers()
  })

  it('vigente ignora la fecha valor futura; ultimo la expone con su fecha real', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-05T18:00:00.000Z'))

    db = crearDb()

    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: null,
      venta: null,
      promedio: 935.4819,
      fechaActualizacion: '2026-12-04T00:00:00-04:00',
    })
    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: null,
      venta: null,
      promedio: 936.3518,
      fechaActualizacion: '2026-12-07T00:00:00-04:00',
    })

    const vigente = obtenerCotizacionVigente(db, 'USD', 'oficial')
    const ultimo = obtenerCotizacionUltima(db, 'USD', 'oficial')

    expect(vigente.promedio).toBe(935.4819)
    expect(vigente.fechaActualizacion).toBe('2026-12-04T00:00:00-04:00')
    expect(ultimo.promedio).toBe(936.3518)
    expect(ultimo.fechaActualizacion).toBe('2026-12-07T00:00:00-04:00')
  })

  it('cuando no hay tasa futura, vigente y ultimo coinciden', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-08T15:00:00.000Z'))

    db = crearDb()

    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: null,
      venta: null,
      promedio: 936.9604,
      fechaActualizacion: '2026-12-08T00:00:00-04:00',
    })

    const vigente = obtenerCotizacionVigente(db, 'USD', 'oficial')
    const ultimo = obtenerCotizacionUltima(db, 'USD', 'oficial')

    expect(vigente.promedio).toBe(936.9604)
    expect(ultimo.promedio).toBe(936.9604)
    expect(ultimo.fechaActualizacion).toBe(vigente.fechaActualizacion)
  })

  it('devuelve null si no hay cotizaciones', () => {
    db = crearDb()

    expect(obtenerCotizacionVigente(db, 'USD', 'oficial')).toBeNull()
    expect(obtenerCotizacionUltima(db, 'USD', 'oficial')).toBeNull()
  })

  it('paralelo: la última captura UTC entre 20:00 y 24:00 VET no se pierde por el filtro de fecha valor', () => {
    vi.useFakeTimers()
    // 06/12 22:00 VET = 07/12 02:00 UTC
    vi.setSystemTime(new Date('2026-12-07T02:00:00.000Z'))

    db = crearDb()

    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'paralelo',
      nombre: 'Paralelo',
      compra: null,
      venta: null,
      promedio: 1081.2,
      fechaActualizacion: '2026-12-07T01:00:00.000Z',
    })

    // Con filtro vigente (fecha valor) quedaría fuera; ultimo la conserva.
    expect(obtenerCotizacionVigente(db, 'USD', 'paralelo')).toBeNull()
    expect(obtenerCotizacionUltima(db, 'USD', 'paralelo').fechaActualizacion)
      .toBe('2026-12-07T01:00:00.000Z')
  })

  it('viernes por la tarde: vigente es viernes y ultimo es lunes', () => {
    vi.useFakeTimers()
    // Viernes 5/12/2026 17:00 VET = 21:00 UTC
    vi.setSystemTime(new Date('2026-12-05T21:00:00.000Z'))

    db = crearDb()

    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: null,
      venta: null,
      promedio: 935.0,
      fechaActualizacion: '2026-12-05T00:00:00-04:00',
    })
    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: null,
      venta: null,
      promedio: 936.5,
      fechaActualizacion: '2026-12-08T00:00:00-04:00',
    })

    expect(obtenerCotizacionVigente(db, 'USD', 'oficial').promedio).toBe(935.0)
    expect(obtenerCotizacionUltima(db, 'USD', 'oficial').promedio).toBe(936.5)
    expect(obtenerCotizacionUltima(db, 'USD', 'oficial').fechaActualizacion)
      .toBe('2026-12-08T00:00:00-04:00')
  })
})

