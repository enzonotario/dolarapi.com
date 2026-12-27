import { monedas } from '@/co/constantes.co.js'
import { grupo } from '@/log.js'
import { debeEjecutarFirecrawlAhora } from '@/utils/firecrawl.js'
import { extraerPreciosInvesting } from '@/utils/investing.js'

export default async function () {
  if (!debeEjecutarFirecrawlAhora()) {
    return []
  }

  const log = grupo({
    cron: 'cron.co.js',
    extractor: 'investing.extractor.co.js',
  })

  const cotizaciones = []

  // Las solicitudes son secuenciales para no superar el límite de Firecrawl.
  for (const moneda of monedas.filter(moneda => moneda.codigo !== 'COP')) {
    const precios = await extraerPreciosInvesting(log, moneda.codigo, 'COP')

    if (precios) {
      cotizaciones.push({
        moneda: moneda.codigo.toUpperCase(),
        nombre: moneda.nombre,
        ...precios,
        fechaActualizacion: new Date().toISOString(),
      })
    }
  }

  return cotizaciones
}
