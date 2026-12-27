import tryToCatch from 'try-to-catch'
import { logError } from '@/log.js'
import { scrapearConFirecrawl } from '@/utils/firecrawl.js'
import { interpretarDecimalEstricto } from '@/utils/numeros.js'
import { CAMPOS_PRECIO } from '@/utils/valores.js'

const FORMATO = 'copiado textualmente como aparece en la página, sin convertirlo (el punto separa miles y la coma separa decimales, por ejemplo "3,3544" o "3.781,4")'

const DESCRIPCIONES = ['compra (bid)', 'venta (ask)', 'cierre anterior (prevClose)']

/**
 * Extrae los precios de un par de monedas de Investing.com.
 *
 * Los precios se piden como texto y se interpretan acá, para no depender de
 * cómo el modelo convierte la coma decimal.
 *
 * @param {object} log
 * @param {string} codigo Código de la moneda cotizada.
 * @param {string} codigoLocal Código de la moneda de la región.
 * @param {string[]} [campos] Nombres de los campos de compra, venta y cierre
 *   anterior, en ese orden.
 * @returns {Promise<object | null>} Precios por campo, o `null` si la solicitud
 *   falla o algún valor es inválido.
 */
export async function extraerPreciosInvesting(log, codigo, codigoLocal, campos = CAMPOS_PRECIO) {
  const [error, datos] = await tryToCatch(scrapearConFirecrawl, log, {
    url: `https://es.investing.com/currencies/${codigo}-${codigoLocal}`.toLowerCase(),
    prompt: `Extrae los valores de compra (bid), venta (ask) y cierre anterior (prevClose) de la cotización de la moneda. Cada valor debe ser un texto ${FORMATO}.`,
    schema: Object.fromEntries(campos.map((campo, indice) => [campo, {
      type: 'string',
      description: `Valor de ${DESCRIPCIONES[indice]} de la moneda, ${FORMATO}`,
    }])),
    required: campos,
  })

  if (error) {
    logError(log, error, {
      moneda: codigo,
    })
    return null
  }

  const precios = Object.fromEntries(
    campos.map(campo => [campo, interpretarDecimalEstricto(datos[campo])]),
  )
  const camposInvalidos = campos.filter(campo => !(precios[campo] > 0))

  if (camposInvalidos.length > 0) {
    log.error({
      moneda: codigo,
      campos: camposInvalidos,
      valoresRecibidos: datos,
      msg: 'Cotización descartada por valores inválidos',
    })
    return null
  }

  return precios
}
