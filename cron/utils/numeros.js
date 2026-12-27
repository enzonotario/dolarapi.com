import parseDecimalNumber from 'parse-decimal-number'

export function interpretarDecimalConComa(valor) {
  valor = valor.replace('$', '') // Quitar el signo de pesos.
  return parseDecimalNumber(valor, '.,')
}

const FORMATO_DECIMAL_CON_COMA = /^(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d+)?$/

/**
 * Interpreta un número con punto de miles y coma decimal, rechazando los
 * textos ambiguos o inválidos (por ejemplo, "3.3544" o "0.602").
 *
 * @param {unknown} valor
 * @returns {number} Número interpretado, o `NaN` si el valor no es válido.
 */
export function interpretarDecimalEstricto(valor) {
  if (typeof valor !== 'string' || !FORMATO_DECIMAL_CON_COMA.test(valor.trim())) {
    return Number.NaN
  }

  return interpretarDecimalConComa(valor.trim())
}
