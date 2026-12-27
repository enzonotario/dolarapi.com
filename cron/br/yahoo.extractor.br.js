import { CAMPOS_PRECIO_BR } from '@/br/constantes.br.js'
import { grupo } from '@/log.js'
import { debeEjecutarFirecrawlAhora } from '@/utils/firecrawl.js'
import { extraerPreciosInvesting } from '@/utils/investing.js'

export default async function () {
  if (!debeEjecutarFirecrawlAhora()) {
    return null
  }

  const log = grupo({
    cron: 'cron.br.js',
    extractor: 'yahoo.extractor.br.js',
    moneda: 'USD',
  })

  const precios = await extraerPreciosInvesting(log, 'USD', 'BRL', CAMPOS_PRECIO_BR)

  if (!precios) {
    return null
  }

  return {
    moeda: 'USD',
    nome: 'Dólar',
    ...precios,
    dataAtualizacao: new Date().toISOString(),
  }
}
