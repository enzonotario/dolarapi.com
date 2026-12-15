import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import extraer from '@/uy/brou.extractor.js'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@/log.js', () => ({
  grupo: vi.fn(),
  logError: vi.fn(),
}))

const paginaCotizaciones = `
  <script>
    Liferay.Portlet.onLoad({ refreshURL: '/c/portal/render_portlet?p_p_id\\x3dcotizacionfull_WAR_broutmfportlet' })
  </script>
`

function fila(nombre, compra, venta) {
  return `
    <tr>
      <td><div class="linea"><div class="bandera"><img></div><p class="moneda">${nombre}</p></div></td>
      <td></td>
      <td><div class="linea"><p class="valor">${compra}</p></div></td>
      <td><div class="linea"><p class="valor1"></p></div></td>
      <td><div class="linea"><p class="valor">${venta}</p></div></td>
      <td><div class="linea"><p class="valor1"></p></div></td>
    </tr>
  `
}

const portlet = `
  <table>
    ${fila('Dólar', '40,60000', '43,00000')}
    ${fila('Dólar eBROU', '41,10000', '42,50000')}
    ${fila('Unidad Indexada', '-', '6,73560')}
    ${fila('Moneda Desconocida', '1,00000', '2,00000')}
  </table>
`

describe('brou.extractor', () => {
  beforeEach(() => {
    axios.get.mockReset()
    axios.get
      .mockResolvedValueOnce({ data: paginaCotizaciones })
      .mockResolvedValueOnce({ data: portlet })
  })

  it('extrae el Dólar eBROU por separado del Dólar', async () => {
    const cotizaciones = await extraer()

    expect(cotizaciones.map(cotizacion => cotizacion.moneda)).toEqual(['USD', 'USD-EBROU', 'UI'])
    expect(cotizaciones[0]).toMatchObject({ moneda: 'USD', nombre: 'Dólar', compra: 40.6, venta: 43 })
    expect(cotizaciones[1]).toMatchObject({ moneda: 'USD-EBROU', nombre: 'Dólar eBROU', compra: 41.1, venta: 42.5 })
    expect(cotizaciones[2]).toMatchObject({ moneda: 'UI', compra: null, venta: 6.7356 })
  })
})
