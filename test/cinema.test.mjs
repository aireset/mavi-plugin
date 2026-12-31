import { test } from 'node:test'
import assert from 'node:assert/strict'

test('o script inicia, segue a rolagem nos dois sentidos e desliga com movimento reduzido', async () => {
  const eventos = {}
  const ouvir = (nome, fn) => {
    eventos[nome] = fn
  }
  const preferencia = { matches: false, addEventListener: (_, fn) => ouvir('reduzir', fn) }
  let topo = 0
  const classes = new Set()
  const partes = Array.from({ length: 4 }, () => ({ style: {}, lastElementChild: { style: {} } }))
  const final = { style: {} }
  const cena = {
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
    isConnected: true,
    getBoundingClientRect: () => ({ top: topo, height: 1800 }),
    firstElementChild: { offsetHeight: 800 },
    querySelectorAll: (seletor) => (seletor === 'li' ? partes : [{ decode: async () => {} }]),
    querySelector: () => final,
  }
  const tela = {
    document: { querySelector: () => cena, addEventListener: ouvir },
    window: { addEventListener: ouvir },
    matchMedia: (q) => (q.includes('reduced-motion') ? preferencia : { addEventListener() {} }),
    innerHeight: 800,
    requestAnimationFrame: (fn) => setImmediate(fn),
  }
  const proximo = () => new Promise((resolve) => setImmediate(resolve))
  Object.assign(globalThis, tela)
  try {
    await import('../plugins/mavi/skills/mavi/assets/cinema.js')
    await proximo()
    assert.ok(classes.has('og-ativa'))
    for (const y of [500, 1000, 500, 0]) {
      topo = -y
      eventos.scroll()
      await proximo()
      assert.equal(final.style.opacity, y === 1000 ? 1 : 0)
      assert.equal(partes[1].style.opacity, y === 500 ? 1 : 0)
    }
    preferencia.matches = true
    await eventos.reduzir()
    assert.equal(classes.size, 0)
    preferencia.matches = false
    await eventos['tema:pagina']()
    assert.ok(classes.has('og-ativa'))
    cena.querySelectorAll = (s) =>
      s === 'li'
        ? partes
        : [
            {
              decode: async () => {
                throw Error('imagem ausente')
              },
            },
          ]
    await eventos['tema:pagina']()
    assert.equal(classes.size, 0)
  } finally {
    for (const nome of Object.keys(tela)) delete globalThis[nome]
  }
})
