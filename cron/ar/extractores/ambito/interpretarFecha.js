import { parse } from 'date-fns'

// Ámbito informa la hora de Argentina sin indicar la zona horaria.
export function interpretarFecha(valor) {
  return parse(`${valor} -03`, 'dd/MM/yyyy - HH:mm x', new Date())
}
