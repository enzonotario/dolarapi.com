import {
  CAMPOS_PRECIO,
  camposAtipicos,
  camposConErrorDeEscala,
  registrarAtipica,
} from '@/utils/valores.js'

/**
 * Combina las cotizaciones publicadas con las recién extraídas, descartando
 * las atípicas que todavía no se confirmaron.
 *
 * @param {object} opciones
 * @param {object} opciones.log
 * @param {object[]} opciones.valoresActuales Cotizaciones publicadas.
 * @param {object[]} opciones.valoresNuevos Cotizaciones extraídas.
 * @param {object} opciones.pendientes Candidatas atípicas, por moneda.
 * @param {boolean} [opciones.descartarErroresDeEscala] Descarta siempre los
 *   errores de escala (x1000 o /1000), aunque se repitan.
 * @param {string} [opciones.campoMoneda] Campo con el código de la moneda.
 * @param {string[]} [opciones.camposPrecio] Campos de precio que se comparan.
 * @returns {{ cotizaciones: object[], pendientes: object }} Cotizaciones a
 *   publicar y candidatas que siguen pendientes.
 */
export function combinarCotizaciones({
  log,
  valoresActuales,
  valoresNuevos,
  pendientes,
  descartarErroresDeEscala = false,
  campoMoneda = 'moneda',
  camposPrecio = CAMPOS_PRECIO,
}) {
  const pendientesNuevos = {}

  const cotizaciones = valoresActuales.map((cotizacion) => {
    const moneda = cotizacion[campoMoneda]
    const cotizacionNueva = valoresNuevos.find(item => item && item[campoMoneda] === moneda)

    if (!cotizacionNueva) {
      // Si la moneda no viene en esta corrida, se conserva la cotización
      // publicada pero se reinicia el contador de atípicas: la recuperación
      // exige apariciones consecutivas del mismo candidato.
      return cotizacion
    }

    const camposEscala = descartarErroresDeEscala
      ? camposConErrorDeEscala(cotizacionNueva, cotizacion, camposPrecio)
      : []

    if (camposEscala.length > 0) {
      // No se registra como pendiente: un error de escala se repite en cada
      // corrida, por lo que la repetición no demuestra que sea correcto.
      log.warn({
        moneda,
        campos: camposEscala,
        valorAnterior: Object.fromEntries(
          camposEscala.map(campo => [campo, cotizacion[campo]]),
        ),
        valorNuevo: Object.fromEntries(
          camposEscala.map(campo => [campo, cotizacionNueva[campo]]),
        ),
        msg: 'Cotización descartada por error de escala',
      })

      return cotizacion
    }

    const campos = camposAtipicos(cotizacionNueva, cotizacion, camposPrecio)

    if (campos.length > 0) {
      const { pendiente, confirmada } = registrarAtipica(
        pendientes[moneda],
        cotizacionNueva,
        campos,
      )

      if (confirmada) {
        log.warn({
          moneda,
          campos,
          repeticiones: pendiente.repeticiones,
          valorAnterior: Object.fromEntries(
            campos.map(campo => [campo, cotizacion[campo]]),
          ),
          msg: 'Cotización atípica aceptada tras repetirse en ejecuciones consecutivas',
        })

        return cotizacionNueva
      }

      pendientesNuevos[moneda] = pendiente

      log.warn({
        moneda,
        campos,
        valorAnterior: Object.fromEntries(
          campos.map(campo => [campo, cotizacion[campo]]),
        ),
        valorNuevo: Object.fromEntries(
          campos.map(campo => [campo, cotizacionNueva[campo]]),
        ),
        repeticiones: pendiente.repeticiones,
        msg: 'Cotización descartada por variación atípica',
      })

      return cotizacion
    }

    return cotizacionNueva
  })

  valoresNuevos.forEach((cotizacionNueva) => {
    if (cotizacionNueva && !cotizaciones.find(c => c[campoMoneda] === cotizacionNueva[campoMoneda])) {
      cotizaciones.push(cotizacionNueva)
    }
  })

  return { cotizaciones, pendientes: pendientesNuevos }
}
