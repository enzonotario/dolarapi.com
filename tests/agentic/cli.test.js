import { describe, expect, it } from 'vitest'
import { main } from '../../packages/dolarapi-cli/src/cli.js'

describe('dolarapi CLI', () => {
  it('lista regiones', async () => {
    const logs = []
    const original = console.log
    console.log = (...args) => logs.push(args.join(' '))
    try {
      await main(['regions'])
    }
    finally {
      console.log = original
    }
    const payload = JSON.parse(logs.join('\n'))
    expect(payload.ar).toBe('https://dolarapi.com')
    expect(payload.ve).toContain('ve.dolarapi.com')
  })

  it('get oficial argentina', async () => {
    const logs = []
    const original = console.log
    console.log = (...args) => logs.push(args.join(' '))
    try {
      await main(['get', '/v1/dolares/oficial'])
    }
    finally {
      console.log = original
    }
    const payload = JSON.parse(logs.join('\n'))
    expect(payload.casa || payload.moneda).toBeTruthy()
  })
})
