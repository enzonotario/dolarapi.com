import Database from 'better-sqlite3'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { obtenerCotizacionActual } from '@/ve/cron.ve.js'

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

function fechaHoyVe() {
  return new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function fechaFuturaVe(dias = 3) {
  const fecha = new Date(Date.now() + dias * 24 * 60 * 60 * 1000)

  return `${fecha.toISOString().slice(0, 10)}T00:00:00-04:00`
}

describe('obtenerCotizacionActual', () => {
  let db

  afterEach(() => {
    db?.close()
  })

  it('devuelve la última cotización publicada aunque su fecha valor sea futura', () => {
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
      fechaActualizacion: fechaFuturaVe(),
    })

    const actual = obtenerCotizacionActual(db, 'USD', 'oficial')

    expect(actual.promedio).toBe(936.3518)
    expect(actual.fechaActualizacion.slice(0, 10)).toBe(fechaHoyVe())
  })

  it('devuelve la cotización más reciente cuando todas tienen fecha pasada', () => {
    db = crearDb()

    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'paralelo',
      nombre: 'Paralelo',
      compra: null,
      venta: null,
      promedio: 1080.1,
      fechaActualizacion: '2026-12-03T21:00:00.000Z',
    })
    insertarCotizacion(db, {
      moneda: 'USD',
      fuente: 'paralelo',
      nombre: 'Paralelo',
      compra: null,
      venta: null,
      promedio: 1080.667065,
      fechaActualizacion: '2026-12-04T21:01:05.091Z',
    })

    const actual = obtenerCotizacionActual(db, 'USD', 'paralelo')

    expect(actual.promedio).toBe(1080.667065)
    expect(actual.fechaActualizacion).toBe('2026-12-04T21:01:05.091Z')
  })

  it('devuelve null si no hay cotizaciones para la moneda y fuente', () => {
    db = crearDb()

    expect(obtenerCotizacionActual(db, 'USD', 'oficial')).toBeNull()
  })
})
