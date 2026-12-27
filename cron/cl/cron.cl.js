import tryToCatch from 'try-to-catch'
import extraer from '@/cl/investing.extractor.cl.js'
import { grupo, logError } from '@/log.js'
import { combinarCotizaciones } from '@/utils/atipicas.js'
import {
  debeEjecutarFirecrawlAhora,
  registrarRegionFallida,
} from '@/utils/firecrawl.js'
import {
  escribirEstadoRegion,
  escribirRutaRegion,
  leerEstadoRegion,
  leerRutaRegion,
} from '@/utils/rutas.js'

const ESTADO_ATIPICAS = 'cotizaciones-atipicas'

export default async function () {
  const log = grupo({
    cron: 'cron.cl.js',
  })

  log.info('Inicio')

  const valoresActuales = (await leerRutaRegion('cl', '/cotizaciones')) || []

  const correspondeExtraer = debeEjecutarFirecrawlAhora()

  const [error, valoresNuevos] = await tryToCatch(extraer)

  if (correspondeExtraer && !valoresNuevos?.length) {
    registrarRegionFallida('cl')
  }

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

  const { cotizaciones, pendientes } = combinarCotizaciones({
    log,
    valoresActuales,
    valoresNuevos,
    pendientes: leerEstadoRegion('cl', ESTADO_ATIPICAS) || {},
    descartarErroresDeEscala: true,
  })

  cotizaciones.forEach((cotizacion) => {
    const moneda = cotizacion.moneda.toLowerCase()
    escribirRutaRegion('cl', `/cotizaciones/${moneda}`, cotizacion)
  })

  escribirRutaRegion('cl', '/cotizaciones', cotizaciones)
  escribirEstadoRegion('cl', ESTADO_ATIPICAS, pendientes)

  log.info('Fin')
}
