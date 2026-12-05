const HOSTS = {
  ar: 'https://dolarapi.com',
  ve: 'https://ve.dolarapi.com',
  cl: 'https://cl.dolarapi.com',
  uy: 'https://uy.dolarapi.com',
  mx: 'https://mx.dolarapi.com',
  bo: 'https://bo.dolarapi.com',
  br: 'https://br.dolarapi.com',
  co: 'https://co.dolarapi.com',
}

const DEFAULT_PATHS = {
  ar: '/v1/dolares',
  ve: '/v1/dolares',
  cl: '/v1/cotizaciones',
  uy: '/v1/cotizaciones',
  mx: '/v1/cotizaciones',
  bo: '/v1/dolares',
  br: '/v1/cotacoes',
  co: '/v1/trm',
}

function printHelp() {
  console.log(`dolarapi — CLI oficial de https://dolarapi.com

Uso:
  dolarapi get [path] [--region ar|ve|cl|uy|mx|bo|br|co]
  dolarapi regions
  dolarapi openapi [--region ar]
  dolarapi --help

Ejemplos:
  dolarapi get
  dolarapi get /v1/dolares/blue
  dolarapi get /v1/dolares/oficial --region ve
  dolarapi openapi --region cl

La API es JSON estático sin autenticación. Preferí OpenAPI:
  https://dolarapi.com/openapi.json
`)
}

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === '--help' || token === '-h') {
      args.help = true
    }
    else if (token === '--region' || token === '-r') {
      args.region = argv[++i]
    }
    else if (token.startsWith('--region=')) {
      args.region = token.slice('--region='.length)
    }
    else {
      args._.push(token)
    }
  }
  return args
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'dolarapi-cli/1.0 (+https://dolarapi.com)',
    },
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}\n${text.slice(0, 400)}`)
  }
  return JSON.parse(text)
}

/**
 * @param {string[]} argv
 */
export async function main(argv) {
  const args = parseArgs(argv)
  if (args.help || args._.length === 0) {
    printHelp()
    return
  }

  const [command, pathArg] = args._
  const region = (args.region || 'ar').toLowerCase()
  const base = HOSTS[region]
  if (!base)
    throw new Error(`Región desconocida: ${region}. Usá: ${Object.keys(HOSTS).join(', ')}`)

  if (command === 'regions') {
    console.log(JSON.stringify(HOSTS, null, 2))
    return
  }

  if (command === 'openapi') {
    const url = `${base}/openapi.json`
    const data = await fetchJson(url)
    console.log(JSON.stringify(data, null, 2))
    return
  }

  if (command === 'get') {
    const path = pathArg || DEFAULT_PATHS[region] || '/v1/dolares'
    const url = new URL(path.startsWith('/') ? path : `/${path}`, base).toString()
    const data = await fetchJson(url)
    console.log(JSON.stringify(data, null, 2))
    return
  }

  throw new Error(`Comando desconocido: ${command}. Probá dolarapi --help`)
}
