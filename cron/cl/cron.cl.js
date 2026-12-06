import tryToCatch from 'try-to-catch'
import extraer from '@/cl/investing.extractor.cl.js'
import { grupo, logError } from '@/log.js'
import {
  escribirRutaRegion,
  leerRutaRegion,
} from '@/utils/rutas.js'
import { camposAtipicos } from '@/utils/valores.js'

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

  const cotizaciones = valoresActuales.map((cotizacion) => {
    const cotizacionNueva = valoresNuevos.find(item => item && item.moneda === cotizacion.moneda)

    if (!cotizacionNueva) {
      return cotizacion
    }

    const campos = camposAtipicos(cotizacionNueva, cotizacion)

    if (campos.length > 0) {
      log.warn({
        moneda: cotizacion.moneda,
        campos,
        valorAnterior: Object.fromEntries(
          campos.map(campo => [campo, cotizacion[campo]]),
        ),
        valorNuevo: Object.fromEntries(
          campos.map(campo => [campo, cotizacionNueva[campo]]),
        ),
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

  log.info('Fin')
}
