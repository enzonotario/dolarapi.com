import tryToCatch from 'try-to-catch'
import { guardarCotizacionesCo } from '@/co/db.co.js'
import extraer from '@/co/investing.extractor.co.js'
import extraerTrm from '@/co/trm.extractor.co.js'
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
    cron: 'cron.co.js',
  })

  try {
    log.info('Inicio')

    // La TRM no depende de Firecrawl: se actualiza en todas las corridas,
    // aunque no haya cotizaciones extraídas.
    const [errorTrm, trm] = await tryToCatch(extraerTrm)

    if (errorTrm) {
      logError(log, errorTrm, 'Error al extraer TRM')
    }
    else if (trm) {
      escribirRutaRegion('co', '/trm', trm)
    }

    const correspondeExtraer = debeEjecutarFirecrawlAhora()

    const [error, valoresExtraidos] = await tryToCatch(extraer)

    if (error) {
      logError(log, error)
    }

    const valoresNuevos = valoresExtraidos || []

    // Una corrida sin extracción no aporta datos: no debe reescribir las
    // cotizaciones ni borrar los candidatos atípicos pendientes, porque las
    // confirmaciones se cuentan entre extracciones efectivas.
    if (valoresNuevos.length === 0) {
      if (correspondeExtraer) {
        registrarRegionFallida('co')
      }

      log.info('Sin cotizaciones extraídas; se conserva el estado')
      log.info('Fin')
      return
    }

    const { cotizaciones, pendientes } = combinarCotizaciones({
      log,
      valoresActuales: (await leerRutaRegion('co', '/cotizaciones')) || [],
      valoresNuevos,
      pendientes: leerEstadoRegion('co', ESTADO_ATIPICAS) || {},
      descartarErroresDeEscala: true,
    })

    cotizaciones.forEach((cotizacion) => {
      const moneda = cotizacion.moneda.toLowerCase()
      escribirRutaRegion('co', `/cotizaciones/${moneda}`, cotizacion)
    })

    escribirRutaRegion('co', '/cotizaciones', cotizaciones)
    escribirEstadoRegion('co', ESTADO_ATIPICAS, pendientes)

    try {
      guardarCotizacionesCo(cotizaciones)
    }
    catch (e) {
      logError(log, e, 'Error al guardar en la base de datos')
    }

    log.info('Fin')
  }
  catch (error) {
    logError(log, error)
  }
}
