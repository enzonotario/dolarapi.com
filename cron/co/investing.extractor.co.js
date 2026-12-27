import tryToCatch from 'try-to-catch'
import { monedas } from '@/co/constantes.co.js'
import { grupo, logError } from '@/log.js'
import {
  debeEjecutarFirecrawlAhora,
  scrapearConFirecrawl,
} from '@/utils/firecrawl.js'
import { interpretarDecimalEstricto } from '@/utils/numeros.js'

const CAMPOS = ['compra', 'venta', 'ultimoCierre']

const FORMATO = 'copiado textualmente como aparece en la página, sin convertirlo (el punto separa miles y la coma separa decimales, por ejemplo "3,3544" o "3.781,4")'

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
    const monedaEnMinusculas = moneda.codigo.toLowerCase()
    const url = `https://es.investing.com/currencies/${monedaEnMinusculas}-cop`

    const [error, datos] = await tryToCatch(scrapearConFirecrawl, log, {
      url,
      prompt: `Extrae los valores de compra (bid), venta (ask) y cierre anterior (prevClose) de la cotización de la moneda. Cada valor debe ser un texto ${FORMATO}.`,
      schema: {
        compra: {
          type: 'string',
          description: `Valor de compra (bid) de la moneda, ${FORMATO}`,
        },
        venta: {
          type: 'string',
          description: `Valor de venta (ask) de la moneda, ${FORMATO}`,
        },
        ultimoCierre: {
          type: 'string',
          description: `Valor de cierre anterior (prevClose) de la moneda, ${FORMATO}`,
        },
      },
      required: CAMPOS,
    })

    if (error) {
      logError(log, error, {
        moneda: moneda.codigo,
      })
      continue
    }

    const valores = Object.fromEntries(
      CAMPOS.map(campo => [campo, interpretarDecimalEstricto(datos[campo])]),
    )
    const camposInvalidos = CAMPOS.filter(campo => !(valores[campo] > 0))

    if (camposInvalidos.length > 0) {
      log.error({
        moneda: moneda.codigo,
        campos: camposInvalidos,
        valoresRecibidos: datos,
        msg: 'Cotización descartada por valores inválidos',
      })
      continue
    }

    cotizaciones.push({
      moneda: moneda.codigo.toUpperCase(),
      nombre: moneda.nombre,
      ...valores,
      fechaActualizacion: new Date().toISOString(),
    })
  }

  return cotizaciones
}
