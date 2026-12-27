import tryToCatch from 'try-to-catch'
import { CAMPOS_PRECIO_BR } from '@/br/constantes.br.js'
import { guardarCotizacionesBr } from '@/br/db.br.js'
import extraer from '@/br/investing.extractor.br.js'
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
    cron: 'cron.br.js',
  })

  try {
    log.info('Inicio')

    const correspondeExtraer = debeEjecutarFirecrawlAhora()

    const [errorExtraccion, valoresExtraidos] = await tryToCatch(extraer)

    if (errorExtraccion) {
      logError(log, errorExtraccion)
    }

    const valoresNuevos = valoresExtraidos || []

    // Una corrida sin extracción no aporta datos: no debe reescribir las
    // cotizaciones ni borrar los candidatos atípicos pendientes, porque las
    // confirmaciones se cuentan entre extracciones efectivas.
    if (valoresNuevos.length === 0) {
      // Todas las cotizaciones de br, incluido USD, provienen de Firecrawl.
      if (correspondeExtraer) {
        registrarRegionFallida('br')
      }

      log.info('Sin cotizaciones extraídas; se conserva el estado')
      log.info('Fin')
      return
    }

    const { cotizaciones, pendientes } = combinarCotizaciones({
      log,
      valoresActuales: (await leerRutaRegion('br', '/cotacoes')) || [],
      valoresNuevos,
      pendientes: leerEstadoRegion('br', ESTADO_ATIPICAS) || {},
      descartarErroresDeEscala: true,
      campoMoneda: 'moeda',
      camposPrecio: CAMPOS_PRECIO_BR,
    })

    cotizaciones.forEach((cotizacion) => {
      const moneda = cotizacion.moeda.toLowerCase()
      escribirRutaRegion('br', `/cotacoes/${moneda}`, cotizacion)
    })

    escribirRutaRegion('br', '/cotacoes', cotizaciones)
    escribirEstadoRegion('br', ESTADO_ATIPICAS, pendientes)

    const [errorDb] = await tryToCatch(guardarCotizacionesBr, cotizaciones)

    if (errorDb) {
      logError(log, errorDb, {
        accion: 'guardarCotizacionesBr',
      })
    }

    log.info('Fin')
  }
  catch (error) {
    logError(log, error)
  }
}
