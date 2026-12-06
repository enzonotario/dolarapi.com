import process from 'node:process'

/**
 * Variación máxima permitida, en porcentaje, entre una cotización nueva y la
 * última almacenada. Se puede configurar con la variable de entorno
 * DOLARAPI_MAX_VARIACION_PORCENTUAL.
 */
export const MAX_VARIACION_PORCENTUAL_POR_DEFECTO = 50

/**
 * Devuelve la variación máxima permitida, en porcentaje.
 *
 * @returns {number} Variación máxima permitida, en porcentaje.
 */
export function maxVariacionPorcentual() {
  const valor = Number(process.env.DOLARAPI_MAX_VARIACION_PORCENTUAL)

  if (Number.isFinite(valor) && valor > 0) {
    return valor
  }

  return MAX_VARIACION_PORCENTUAL_POR_DEFECTO
}

/**
 * Indica si un valor se aleja del anterior más del porcentaje permitido.
 *
 * Los valores no numéricos o no positivos se consideran atípicos. Si no hay
 * un valor anterior válido, el valor nuevo se acepta.
 *
 * @param {number} valorNuevo
 * @param {number} valorAnterior
 * @param {number} [maxVariacion]
 * @returns {boolean} `true` si la variación supera el máximo permitido.
 */
export function esValorAtipico(
  valorNuevo,
  valorAnterior,
  maxVariacion = maxVariacionPorcentual(),
) {
  if (!Number.isFinite(valorNuevo) || valorNuevo <= 0) {
    return true
  }

  if (!Number.isFinite(valorAnterior) || valorAnterior <= 0) {
    return false
  }

  const variacion
    = Math.abs(valorNuevo - valorAnterior) / valorAnterior * 100

  return variacion > maxVariacion
}

/**
 * Devuelve los campos numéricos de la cotización nueva que se alejan
 * demasiado de la cotización anterior.
 *
 * @param {object} nueva
 * @param {object} anterior
 * @param {number} [maxVariacion]
 * @returns {string[]} Campos atípicos de la cotización nueva.
 */
export function camposAtipicos(
  nueva,
  anterior,
  maxVariacion = maxVariacionPorcentual(),
) {
  const campos = ['compra', 'venta', 'ultimoCierre']

  return campos.filter((campo) => {
    if (nueva[campo] == null) {
      return false
    }

    return esValorAtipico(nueva[campo], anterior[campo], maxVariacion)
  })
}
