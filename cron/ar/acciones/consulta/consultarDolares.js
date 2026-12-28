import tryToCatch from 'try-to-catch'
import { consultarAmbito } from '@/ar/acciones/consulta/consultarAmbito.js'
import { extraerDolares as extraerDolarHoy } from '@/ar/acciones/extraccion/extraerDolares.js'
import { grupo, logError } from '@/log.js'
import { leerRuta } from '@/utils/rutas.js'
import { unificar } from '@/utils/unificar.js'

// Casas cuya diferencia entre compra y venta se controla. En 2026 no superó el
// 3,6 % con datos correctos.
const CASAS_CON_CONTROL_DE_DIFERENCIA = ['bolsa', 'contadoconliqui']

const DIFERENCIA_MAXIMA = 0.05

async function nuevosValores() {
  const log = grupo({
    cron: 'cron.ar.js',
    accion: 'consultarDolares',
  })

  const [errorDolarHoy, dolaresNoCalculados] = await tryToCatch(extraerDolarHoy)

  if (errorDolarHoy) {
    logError(log, errorDolarHoy, {
      extractor: 'extraerDolarHoy',
    })
  }

  const [errorAmbito, dolaresAmbito] = await tryToCatch(consultarAmbito)

  if (errorAmbito) {
    logError(log, errorAmbito, {
      extractor: 'consultarAmbito',
    })
  }

  const dolaresMayoristaAmbito = (dolaresAmbito || [])
    .filter(dolar => dolar.casa === 'mayorista')
    .map(normalizarDolar)

  const dolarOficial = dolarOficialDesdeBna(dolaresAmbito)

  const dolares = [
    ...(dolarOficial ? [dolarOficial] : []),
    ...dolaresMayoristaAmbito,
    ...reemplazarDolaresInvalidos({ log, dolares: dolaresNoCalculados, dolaresAmbito })
      .filter(dolar => !['oficial', 'mayorista'].includes(dolar.casa)),
    ...(dolarOficial ? [calcularDolarTarjeta(dolarOficial)] : []),
  ]

  return dolares
}

export function tieneDiferenciaValida({ compra, venta }) {
  return compra > 0
    && venta >= compra
    && (venta - compra) / compra <= DIFERENCIA_MAXIMA
}

/**
 * Reemplaza por el valor de Ámbito los dólares MEP y CCL de DolarHoy cuya
 * diferencia entre compra y venta no es válida. Si Ámbito tampoco tiene un valor
 * válido, omite el dólar para que se conserve el publicado.
 */
export function reemplazarDolaresInvalidos({ log, dolares, dolaresAmbito }) {
  return (dolares || []).flatMap((dolar) => {
    if (!CASAS_CON_CONTROL_DE_DIFERENCIA.includes(dolar.casa) || tieneDiferenciaValida(dolar)) {
      return [dolar]
    }

    const dolarAmbito = (dolaresAmbito || [])
      .find(({ casa }) => casa === dolar.casa)

    const reemplazo = dolarAmbito && tieneDiferenciaValida(dolarAmbito)
      ? normalizarDolar(dolarAmbito)
      : null

    log.warn({
      msg: 'Cotización de DolarHoy descartada por diferencia entre compra y venta',
      casa: dolar.casa,
      compra: dolar.compra,
      venta: dolar.venta,
      reemplazo: reemplazo ? 'ambito' : 'publicado',
    })

    return reemplazo ? [reemplazo] : []
  })
}

export function normalizarDolar(dolar) {
  return {
    moneda: dolar.moneda,
    casa: dolar.casa,
    nombre: dolar.nombre,
    compra: dolar.compra,
    venta: dolar.venta,
    fechaActualizacion: dolar.fechaActualizacion,
  }
}

export function dolarOficialDesdeBna(dolaresAmbito) {
  const dolarBna = (dolaresAmbito || []).find(dolar => dolar.casa === 'bna')

  if (!dolarBna) {
    return null
  }

  return normalizarDolar({
    ...dolarBna,
    casa: 'oficial',
    nombre: 'Oficial',
  })
}

export function calcularDolarTarjeta(dolarOficial) {
  const impuestos = 0.3

  const compra = Number((dolarOficial.compra * (1 + impuestos)).toFixed(2))

  const venta = Number((dolarOficial.venta * (1 + impuestos)).toFixed(2))

  return {
    moneda: dolarOficial.moneda,
    casa: 'tarjeta',
    nombre: 'Tarjeta',
    compra,
    venta,
    fechaActualizacion: dolarOficial.fechaActualizacion,
  }
}

export async function consultarDolares() {
  const valoresActuales = await leerRuta('/dolares')

  const valoresNuevos = await nuevosValores()

  const dolares = unificar(valoresActuales, valoresNuevos, 'casa')

  return dolares.map(dolar => ['oficial', 'mayorista'].includes(dolar.casa) ? normalizarDolar(dolar) : dolar)
}
