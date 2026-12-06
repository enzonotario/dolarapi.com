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

/**
 * Cantidad de ejecuciones consecutivas en las que una misma cotización
 * atípica debe repetirse para aceptarla como nuevo valor de referencia. Se
 * puede configurar con la variable de entorno DOLARAPI_CONFIRMACIONES_ATIPICAS.
 */
export const CONFIRMACIONES_ATIPICAS_POR_DEFECTO = 3

/**
 * Variación máxima, en porcentaje, entre dos cotizaciones atípicas para
 * considerarlas la misma cotización repetida.
 */
export const TOLERANCIA_CONFIRMACION_PORCENTUAL = 5

/**
 * Devuelve la cantidad de confirmaciones necesarias.
 *
 * @returns {number} Confirmaciones necesarias para aceptar una cotización atípica.
 */
export function confirmacionesAtipicas() {
  const valor = Number(process.env.DOLARAPI_CONFIRMACIONES_ATIPICAS)

  if (Number.isInteger(valor) && valor > 0) {
    return valor
  }

  return CONFIRMACIONES_ATIPICAS_POR_DEFECTO
}

/**
 * Registra una cotización atípica y decide si ya se confirmó.
 *
 * Si la última cotización almacenada es la errónea, todas las cotizaciones
 * correctas posteriores se ven atípicas respecto de ella. Para no quedar
 * bloqueados, una cotización atípica se acepta cuando se repite, con los
 * mismos campos y dentro de la tolerancia, en `confirmaciones` ejecuciones
 * consecutivas. Un pico aislado no llega a confirmarse.
 *
 * @param {object | undefined} pendiente Registro previo de la moneda.
 * @param {object} nueva Cotización atípica recibida.
 * @param {string[]} campos Campos atípicos de la cotización nueva.
 * @param {number} [confirmaciones]
 * @returns {{ pendiente: object, confirmada: boolean }} Registro actualizado
 *   y si la cotización quedó confirmada.
 */
export function registrarAtipica(
  pendiente,
  nueva,
  campos,
  confirmaciones = confirmacionesAtipicas(),
) {
  const valores = Object.fromEntries(campos.map(campo => [campo, nueva[campo]]))

  const repetida = pendiente != null
    && Object.keys(pendiente.valores).length === campos.length
    && campos.every(campo =>
      campo in pendiente.valores
      && !esValorAtipico(
        valores[campo],
        pendiente.valores[campo],
        TOLERANCIA_CONFIRMACION_PORCENTUAL,
      ),
    )

  const registro = {
    valores,
    repeticiones: repetida ? pendiente.repeticiones + 1 : 1,
  }

  return {
    pendiente: registro,
    confirmada: registro.repeticiones >= confirmaciones,
  }
}
