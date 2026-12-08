import tryToCatch from 'try-to-catch'
import { grupo, logError } from '@/log.js'
import { escribirRutaRegion } from '@/utils/rutas.js'
import { abrirBD, cerrarBD } from '@/utils/sqlite.js'
import extraerDolarBcv, { extraerEurBcv } from '@/ve/bcv.extractor.js'
import { guardarCotizacionesVe } from '@/ve/db.ve.js'
import extraerDolarYadio, { extraerEurYadio } from '@/ve/yadio.extractor.js'

const RUTA_DB = './datos/ve/ve.sqlite'

function fechaHoyVe() {
  const offsetMs = -4 * 60 * 60 * 1000

  return new Date(new Date().getTime() + offsetMs)
    .toISOString()
    .slice(0, 10)
}

/**
 * Recorta a hoy (VET) una fecha que todavía no ocurrió, como la fecha valor
 * que el BCV publica por adelantado.
 *
 * Se compara el instante y no el día escrito en el texto: una captura
 * paralelo guardada en UTC entre las 20:00 y las 24:00 VET ya tiene el día UTC
 * siguiente, pero no es futura y debe conservar su hora.
 *
 * @param {string} fechaActualizacion
 * @returns {string}
 */
function clampearFechaHoy(fechaActualizacion) {
  if (!fechaActualizacion)
    return fechaActualizacion

  if (new Date(fechaActualizacion).getTime() > Date.now())
    return `${fechaHoyVe()}T00:00:00-04:00`

  return fechaActualizacion
}

function yaExisteOficialEnDb(db, moneda, fechaActualizacion) {
  const fecha = fechaActualizacion.slice(0, 10)

  return (db
    .prepare('SELECT 1 FROM cotizaciones WHERE moneda = ? AND fuente = \'oficial\' AND date(fechaActualizacion) = date(?)')
    .get(moneda, fecha) != null)
}

export default async function () {
  const log = grupo({
    cron: 'cron.ve.js',
  })

  log.info('Inicio')

  const extraido = await extraer(log)

  const [errorDb] = await tryToCatch(guardarEnDb, extraido, log)

  if (errorDb) {
    logError(log, errorDb, {
      etapa: 'guardado',
    })
  }

  const [errorEndpoints] = await tryToCatch(generarEndpoints)

  if (errorEndpoints) {
    logError(log, errorEndpoints, {
      etapa: 'endpoints',
    })
  }

  log.info('Fin')
}

async function extraer(log) {
  const [errorBcv, dolarBcv] = await tryToCatch(extraerDolarBcv)

  if (errorBcv) {
    logError(log, errorBcv, {
      extractor: 'bcv.extractor.js',
    })
  }

  const [errorEurBcv, euroBcv] = await tryToCatch(extraerEurBcv)

  if (errorEurBcv) {
    logError(log, errorEurBcv, {
      extractor: 'bcv.extractor.js (EUR)',
    })
  }

  const [errorYadio, dolaresYadio] = await tryToCatch(extraerDolarYadio)

  if (errorYadio) {
    logError(log, errorYadio, {
      extractor: 'yadio.extractor.js',
    })
  }

  const [errorEurYadio, euroYadio] = await tryToCatch(extraerEurYadio)

  if (errorEurYadio) {
    logError(log, errorEurYadio, {
      extractor: 'yadio.extractor.js (EUR)',
    })
  }

  return {
    dolarBcv,
    dolaresYadio,
    euroBcv,
    euroYadio,
  }
}

async function guardarEnDb({ dolarBcv, dolaresYadio, euroBcv, euroYadio }, log) {
  const cotizaciones = []

  if (dolarBcv) {
    cotizaciones.push({
      moneda: 'USD',
      fuente: 'oficial',
      nombre: 'Dólar',
      compra: dolarBcv.compra,
      venta: dolarBcv.venta,
      promedio: dolarBcv.promedio,
      fechaActualizacion: dolarBcv.fechaActualizacion,
    })
  }

  if (euroBcv) {
    cotizaciones.push({
      moneda: 'EUR',
      fuente: 'oficial',
      nombre: 'Euro',
      compra: euroBcv.compra,
      venta: euroBcv.venta,
      promedio: euroBcv.promedio,
      fechaActualizacion: euroBcv.fechaActualizacion,
    })
  }

  if (dolaresYadio && dolaresYadio.length > 0) {
    dolaresYadio.forEach((d) => {
      cotizaciones.push({
        moneda: 'USD',
        fuente: 'paralelo',
        nombre: 'Paralelo',
        compra: d.compra,
        venta: d.venta,
        promedio: d.promedio,
        fechaActualizacion: d.fechaActualizacion,
      })
    })
  }

  if (euroYadio) {
    cotizaciones.push({
      moneda: 'EUR',
      fuente: 'paralelo',
      nombre: 'Paralelo',
      compra: euroYadio.compra,
      venta: euroYadio.venta,
      promedio: euroYadio.promedio,
      fechaActualizacion: euroYadio.fechaActualizacion,
    })
  }

  if (cotizaciones.length === 0)
    return

  const db = abrirBD(RUTA_DB)
  const cotizacionesNuevas = cotizaciones.filter(c => c.fuente !== 'oficial' || !yaExisteOficialEnDb(db, c.moneda, c.fechaActualizacion))

  cerrarBD(db)

  if (cotizacionesNuevas.length > 0) {
    const [error] = await tryToCatch(guardarCotizacionesVe, cotizacionesNuevas)

    if (error) {
      logError(log, error, {
        accion: 'guardarCotizacionesVe',
      })
    }
  }
}

/**
 * Tasa vigente hoy (VET): última fila con fecha valor <= hoy.
 * Mantiene el contrato de #68 para `/oficial`.
 *
 * @param {object} db
 * @param {string} moneda
 * @param {string} fuente
 * @returns {object|null}
 */
export function obtenerCotizacionVigente(db, moneda, fuente) {
  const fila = db
    .prepare(`SELECT * FROM cotizaciones
     WHERE moneda = ? AND fuente = ? AND date(fechaActualizacion) <= ?
     ORDER BY fechaActualizacion DESC
     LIMIT 1`)
    .get(moneda, fuente, fechaHoyVe())

  if (!fila)
    return null

  return {
    ...fila,
    fechaActualizacion: clampearFechaHoy(fila.fechaActualizacion),
  }
}

/**
 * Última cotización publicada por la fuente, aunque la fecha valor sea futura.
 * Para el BCV alimenta `/oficial/ultimo` (#88) sin alterar `/oficial`.
 *
 * @param {object} db
 * @param {string} moneda
 * @param {string} fuente
 * @returns {object|null}
 */
export function obtenerCotizacionUltima(db, moneda, fuente) {
  const fila = db
    .prepare(`SELECT * FROM cotizaciones
     WHERE moneda = ? AND fuente = ?
     ORDER BY fechaActualizacion DESC
     LIMIT 1`)
    .get(moneda, fuente)

  if (!fila)
    return null

  return { ...fila }
}

async function generarEndpoints() {
  const db = abrirBD(RUTA_DB)

  const usdOficial = obtenerCotizacionVigente(db, 'USD', 'oficial')
  const usdOficialUltimo = obtenerCotizacionUltima(db, 'USD', 'oficial')
  // Paralelo es captura en vivo (Yadio), no fecha valor BCV: usar la última fila.
  const usdParalelo = (() => {
    const fila = obtenerCotizacionUltima(db, 'USD', 'paralelo')
    return fila
      ? { ...fila, fechaActualizacion: clampearFechaHoy(fila.fechaActualizacion) }
      : null
  })()
  const eurOficial = obtenerCotizacionVigente(db, 'EUR', 'oficial')
  const eurOficialUltimo = obtenerCotizacionUltima(db, 'EUR', 'oficial')
  const eurParalelo = (() => {
    const fila = obtenerCotizacionUltima(db, 'EUR', 'paralelo')
    return fila
      ? { ...fila, fechaActualizacion: clampearFechaHoy(fila.fechaActualizacion) }
      : null
  })()

  const orden = ['oficial', 'paralelo']

  const dolares = [usdOficial, usdParalelo]
    .filter(Boolean)
    .sort((a, b) => orden.indexOf(a.fuente) - orden.indexOf(b.fuente))

  dolares.forEach(d => escribirRutaRegion('ve', `/dolares/${d.fuente}`, d))
  if (usdOficialUltimo)
    escribirRutaRegion('ve', '/dolares/oficial/ultimo', usdOficialUltimo)
  escribirRutaRegion('ve', '/dolares', dolares)

  const cotizaciones = [usdOficial, eurOficial].filter(Boolean)
  escribirRutaRegion('ve', '/cotizaciones', cotizaciones)

  const euros = [eurOficial, eurParalelo]
    .filter(Boolean)
    .sort((a, b) => orden.indexOf(a.fuente) - orden.indexOf(b.fuente))

  euros.forEach(e => escribirRutaRegion('ve', `/euros/${e.fuente}`, e))
  if (eurOficialUltimo)
    escribirRutaRegion('ve', '/euros/oficial/ultimo', eurOficialUltimo)
  escribirRutaRegion('ve', '/euros', euros)

  const rutas = [{
    moneda: 'USD',
    fuente: 'oficial',
    ruta: '/historicos/dolares/oficial',
  }, {
    moneda: 'USD',
    fuente: 'paralelo',
    ruta: '/historicos/dolares/paralelo',
  }, {
    moneda: 'EUR',
    fuente: 'oficial',
    ruta: '/historicos/euros/oficial',
  }, {
    moneda: 'EUR',
    fuente: 'paralelo',
    ruta: '/historicos/euros/paralelo',
  }]

  const dolaresHistoricos = []
  const eurosHistoricos = []
  const dolaresPorFecha = {}
  const eurosPorFecha = {}

  for (const { moneda, fuente, ruta } of rutas) {
    const filas = db
      .prepare(`SELECT * FROM cotizaciones
       WHERE (moneda, fuente, fechaActualizacion) IN (
         SELECT moneda, fuente, max(fechaActualizacion)
         FROM cotizaciones
         WHERE moneda = ? AND fuente = ?
         GROUP BY moneda, fuente, date(fechaActualizacion)
       )
       ORDER BY fechaActualizacion`)
      .all(moneda, fuente)

    const historico = []

    for (const f of filas) {
      const item = {
        fuente,
        compra: f.compra,
        venta: f.venta,
        promedio: f.promedio,
        fecha: f.fechaActualizacion.slice(0, 10),
      }

      if (moneda === 'EUR')
        item.moneda = 'EUR'

      historico.push(item)

      const fecha = item.fecha
      const [yyyy, mm, dd] = fecha.split('-')

      await escribirRutaRegion('ve', `${ruta}/${yyyy}/${mm}/${dd}`, item)

      if (moneda === 'USD') {
        if (!dolaresPorFecha[fecha])
          dolaresPorFecha[fecha] = []

        dolaresPorFecha[fecha].push(item)
      }
      else {
        if (!eurosPorFecha[fecha])
          eurosPorFecha[fecha] = []

        eurosPorFecha[fecha].push(item)
      }
    }

    await escribirRutaRegion('ve', ruta, historico)

    if (moneda === 'USD') {
      dolaresHistoricos.push({
        fuente,
        historico,
      })
    }
    else {
      eurosHistoricos.push({
        fuente,
        historico,
      })
    }
  }

  cerrarBD(db)

  for (const fecha of Object.keys(dolaresPorFecha)) {
    const [yyyy, mm, dd] = fecha.split('-')
    const items = dolaresPorFecha[fecha]

    items.sort((a, b) => orden.indexOf(a.fuente) - orden.indexOf(b.fuente))
    await escribirRutaRegion('ve', `/historicos/dolares/${yyyy}/${mm}/${dd}`, items)
  }

  for (const fecha of Object.keys(eurosPorFecha)) {
    const [yyyy, mm, dd] = fecha.split('-')
    const items = eurosPorFecha[fecha]

    items.sort((a, b) => orden.indexOf(a.fuente) - orden.indexOf(b.fuente))
    await escribirRutaRegion('ve', `/historicos/euros/${yyyy}/${mm}/${dd}`, items)
  }

  function aplanarPorDia(historicos) {
    const porFecha = {}

    historicos.forEach(({ fuente, historico }) => {
      historico.forEach((item) => {
        const fecha = item.fecha

        if (!porFecha[fecha])
          porFecha[fecha] = {}

        porFecha[fecha][fuente] = item
      })
    })
    const fechas = Object
      .keys(porFecha)
      .sort()

    const resultado = []

    fechas.forEach((fecha) => {
      ['oficial', 'paralelo'].forEach((fuente) => {
        const item = porFecha[fecha][fuente]

        if (item) {
          resultado.push({
            fuente,
            compra: item.compra,
            venta: item.venta,
            promedio: item.promedio,
            fecha,
          })
        }
      })
    })
    return resultado
  }

  await escribirRutaRegion('ve', '/historicos/dolares', aplanarPorDia(dolaresHistoricos))
  await escribirRutaRegion('ve', '/historicos/euros', aplanarPorDia(eurosHistoricos).map(e => ({
    ...e,
    moneda: 'EUR',
  })))
}
