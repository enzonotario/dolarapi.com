import process from 'node:process'

export const CAMPOS_PRECIO = ['compra', 'venta', 'ultimoCierre']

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
 * @param {string[]} [campos] Campos de precio que se comparan.
 * @param {number} [maxVariacion]
 * @returns {string[]} Campos atípicos de la cotización nueva.
 */
export function camposAtipicos(
  nueva,
  anterior,
  campos = CAMPOS_PRECIO,
  maxVariacion = maxVariacionPorcentual(),
) {
  return campos.filter((campo) => {
    if (nueva[campo] == null) {
      return false
    }

    return esValorAtipico(nueva[campo], anterior[campo], maxVariacion)
  })
}

/**
 * Devuelve los campos cuya relación con la cotización anterior es de
 * alrededor de 1000 o 1/1000 (±20 %), típica de confundir el separador
 * decimal con el de miles.
 *
 * @param {object} nueva
 * @param {object} anterior
 * @param {string[]} [campos] Campos de precio que se comparan.
 * @returns {string[]} Campos con error de escala.
 */
export function camposConErrorDeEscala(nueva, anterior, campos = CAMPOS_PRECIO) {
  return campos.filter((campo) => {
    const relacion = nueva[campo] / anterior[campo]

    return [relacion, 1 / relacion].some(valor => valor >= 800 && valor <= 1200)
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
 * Indica si un valor puede usarse como referencia de confirmación.
 *
 * @param {number} valor
 * @returns {boolean}
 */
function esValorConfirmable(valor) {
  return Number.isFinite(valor) && valor > 0
}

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
 * Una referencia pendiente inválida (0, negativa o no finita) no cuenta como
 * repetición: sirve para no bloquear la recuperación frente a un valor
 * publicado inválido, pero no demuestra similitud entre candidatos. Tampoco
 * se confirma un candidato inválido, aunque el umbral sea 1.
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
  const valoresConfirmables = campos.every(campo => esValorConfirmable(valores[campo]))

  const repetida = pendiente != null
    && valoresConfirmables
    && Object.keys(pendiente.valores).length === campos.length
    && campos.every(campo =>
      campo in pendiente.valores
      && esValorConfirmable(pendiente.valores[campo])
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
    confirmada: valoresConfirmables && registro.repeticiones >= confirmaciones,
  }
}
