import tryToCatch from 'try-to-catch'
import extraer from '@/cl/investing.extractor.cl.js'
import { grupo, logError } from '@/log.js'
import {
  escribirEstadoRegion,
  escribirRutaRegion,
  leerEstadoRegion,
  leerRutaRegion,
} from '@/utils/rutas.js'
import { camposAtipicos, registrarAtipica } from '@/utils/valores.js'

const ESTADO_ATIPICAS = 'cotizaciones-atipicas'

export default async function () {
  const log = grupo({
    cron: 'cron.cl.js',
  })

  log.info('Inicio')

  const valoresActuales = (await leerRutaRegion('cl', '/cotizaciones')) || []

  const [error, valoresNuevos] = await tryToCatch(extraer)

  if (error) {
    logError(log, error)
    log.info('Fin')
    return
  }

  // El extractor devuelve [] cuando no es horario de scraping (solo corre a
  // las 12 y 20 UTC). Una corrida así no aporta datos: no debe reescribir las
  // cotizaciones ni borrar los candidatos atípicos pendientes, porque las
  // confirmaciones se cuentan entre extracciones efectivas.
  if (valoresNuevos.length === 0) {
    log.info('Sin cotizaciones extraídas; se conserva el estado')
    log.info('Fin')
    return
  }

  const pendientes = leerEstadoRegion('cl', ESTADO_ATIPICAS) || {}
  const pendientesNuevos = {}

  const cotizaciones = valoresActuales.map((cotizacion) => {
    const cotizacionNueva = valoresNuevos.find(item => item && item.moneda === cotizacion.moneda)

    if (!cotizacionNueva) {
      // Si la moneda no viene en esta corrida, se conserva la cotización
      // publicada pero se reinicia el contador de atípicas: la recuperación
      // exige apariciones consecutivas del mismo candidato.
      return cotizacion
    }

    const campos = camposAtipicos(cotizacionNueva, cotizacion)

    if (campos.length > 0) {
      const { pendiente, confirmada } = registrarAtipica(
        pendientes[cotizacion.moneda],
        cotizacionNueva,
        campos,
      )

      if (confirmada) {
        log.warn({
          moneda: cotizacion.moneda,
          campos,
          repeticiones: pendiente.repeticiones,
          valorAnterior: Object.fromEntries(
            campos.map(campo => [campo, cotizacion[campo]]),
          ),
          msg: 'Cotización atípica aceptada tras repetirse en ejecuciones consecutivas',
        })

        return cotizacionNueva
      }

      pendientesNuevos[cotizacion.moneda] = pendiente

      log.warn({
        moneda: cotizacion.moneda,
        campos,
        valorAnterior: Object.fromEntries(
          campos.map(campo => [campo, cotizacion[campo]]),
        ),
        valorNuevo: Object.fromEntries(
          campos.map(campo => [campo, cotizacionNueva[campo]]),
        ),
        repeticiones: pendiente.repeticiones,
        msg: 'Cotización descartada por variación atípica',
      })

      return cotizacion
    }

    return cotizacionNueva
  })

  valoresNuevos.forEach((cotizacionNueva) => {
    if (cotizacionNueva && !cotizaciones.find(c => c.moneda === cotizacionNueva.moneda)) {
      cotizaciones.push(cotizacionNueva)
    }
  })

  cotizaciones.forEach((cotizacion) => {
    const moneda = cotizacion.moneda.toLowerCase()
    escribirRutaRegion('cl', `/cotizaciones/${moneda}`, cotizacion)
  })

  escribirRutaRegion('cl', '/cotizaciones', cotizaciones)
  escribirEstadoRegion('cl', ESTADO_ATIPICAS, pendientesNuevos)

  log.info('Fin')
}
