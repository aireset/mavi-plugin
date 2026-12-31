import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { comecar } from '../plugins/mavi/skills/mavi/scripts/conversa.mjs'

const raiz = new URL('../plugins/mavi/', import.meta.url)
const base = new URL('skills/mavi/', raiz)
const cli = fileURLToPath(new URL('scripts/mavi.mjs', base))
const ler = (arquivo) => readFileSync(new URL(arquivo, base), 'utf8')
const nova = () => JSON.parse(ler('assets/exemplo/ficha.json'))
const original = globalThis.fetch
const anterior = process.env.MAVI_CHAVE
const loja = { tenantId: 42, origem: 'https://papelaria.example' }
let chamadas
beforeEach(() => {
  process.env.MAVI_CHAVE = randomUUID()
  chamadas = []
  globalThis.fetch = async (url, init) => {
    chamadas.push([url.href, init.method, init.body, init.redirect])
    return Response.json({ ...loja, outro: 'ignorar' })
  }
})
afterEach(() => {
  globalThis.fetch = original
  if (anterior === undefined) delete process.env.MAVI_CHAVE
  else process.env.MAVI_CHAVE = anterior
})

test('a primeira conversa pede marca, fontes, catálogo e piloto mesmo sem credenciais', async () => {
  const local = await comecar(nova(), true)
  assert.equal(local.conexao, 'local')
  delete process.env.MAVI_CHAVE
  const r = await comecar()
  assert.equal(r.conexao, 'sem-chave')
  for (const termo of [
    'Mavi',
    'marca',
    'logo',
    'Instagram',
    'base de informações',
    'catálogo',
    'fotos',
    'vídeos',
    'animação',
    'piloto',
  ])
    assert.ok(r.perguntas.join(' ').includes(termo), termo)
  assert.equal(chamadas.length, 0)
})

test('uma nova abertura relê só a identidade e aproveita a ficha sem repetir dados privados', async () => {
  const dado = randomUUID()
  const ficha = { ...nova(), ...loja, logo: dado, instagram: 'não tenho', fotos: 'depois' }
  const a = await comecar(ficha)
  assert.deepEqual(a.loja, loja)
  assert.equal(a.conexao, 'identificada')
  assert.doesNotMatch(a.perguntas.join(' '), /(?<!\p{L})(?:logo|Instagram|fotos)(?!\p{L})/iu)
  assert.ok(!JSON.stringify(a).includes(dado))
  assert.ok(!JSON.stringify(a).includes(process.env.MAVI_CHAVE))
  for (const k in ficha) if (ficha[k] === '') ficha[k] = 'respondido'
  const b = await comecar(ficha)
  assert.equal(b.perguntas.length, 1)
  assert.match(b.perguntas[0], /Confirma a loja/)
  assert.deepEqual(
    chamadas,
    Array(2).fill(['https://mavi.grupomali.com.br/api/v1/identidade', 'GET', undefined, 'error']),
  )
})

test('em divergência não apresenta a loja errada nem consulta o catálogo', async () => {
  for (const ficha of [{ tenantId: 41 }, { origem: 'https://outra.example' }]) {
    const r = await comecar(ficha)
    assert.equal(r.conexao, 'divergente')
    assert.equal(r.loja, undefined)
    assert.ok(!JSON.stringify(r).includes(loja.origem))
  }
  assert.equal(chamadas.length, 2)
})

test('erros de acesso, rede e resposta ficam separados de uma conexão confirmada', async () => {
  for (const status of [401, 403, 429, 500, 200, 0]) {
    globalThis.fetch = async () => {
      if (!status) throw Error(process.env.MAVI_CHAVE)
      return Response.json({ erro: process.env.MAVI_CHAVE }, { status })
    }
    const r = await comecar()
    assert.equal(r.conexao, [401, 403].includes(status) ? 'acesso-negado' : 'nao-verificada')
    assert.equal(r.loja, undefined)
    assert.ok(!JSON.stringify(r).includes(process.env.MAVI_CHAVE))
  }
})

test('a ficha não pode fornecer chaves, trocar rotas ou executar ações', async () => {
  for (const ficha of [
    { tenantId: '42' },
    { origem: 'https://outra.example/x' },
    { logo: {} },
    { destino: 'outro' },
    { chave: randomUUID() },
    null,
  ])
    await assert.rejects(comecar(ficha))
  assert.equal(chamadas.length, 0)
})

test('a CLI entrega o prompt integral, aceita ficha local e rejeita parâmetros inesperados', () => {
  const rodar = (...args) =>
    spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, MAVI_CHAVE: '' } })
  const r = rodar('prompt')
  assert.equal(r.status, 0)
  assert.equal(r.stdout.trim(), ler('references/loja-animada.md').trim())
  const l = rodar('comecar', fileURLToPath(new URL('assets/exemplo/ficha.json', base)), '--local')
  assert.equal(l.status, 0)
  assert.equal(JSON.parse(l.stdout).conexao, 'local')
  assert.notEqual(rodar('comecar', '--enviar').status, 0)
  assert.notEqual(rodar('prompt', '--extra').status, 0)
})

test('o marketplace e os três manifestos distribuem a mesma versão e a abertura guiada', () => {
  const json = (p) => JSON.parse(readFileSync(new URL(p, raiz), 'utf8'))
  const versao = json('../../package.json').version
  const codex = json('.codex-plugin/plugin.json')
  const portatil = json('plugin.json')
  for (const item of [
    codex,
    portatil,
    json('.claude-plugin/plugin.json'),
    json('../../.claude-plugin/marketplace.json').plugins[0],
  ]) {
    assert.equal(item.version, versao)
    assert.equal(item.name, 'mavi')
  }
  assert.deepEqual(codex.interface, portatil.extensions['com.openai'].interface)
  const avulsa = ler('agents/openai.yaml')
  assert.ok(avulsa.includes(codex.interface.shortDescription))
  assert.match(avulsa, /default_prompt: "Use \$mavi .*conexão.*logo.*Instagram.*catálogo.*piloto/)
  assert.match(codex.interface.defaultPrompt[0], /conexão.*logo.*Instagram.*catálogo/i)
  assert.ok(codex.interface.defaultPrompt.some((s) => s.includes('animada')))
  for (const ref of ['abertura', 'loja-animada', 'movimento'])
    assert.ok(
      ler('SKILL.md').includes('references/' + ref + '.md') && ler('references/' + ref + '.md').length > 300,
    )
})

test('oferece recomendação na criação e respeita a direção já escolhida', async () => {
  const inicial = await comecar({}, true)
  assert.match(inicial.perguntas[1], /tradicional.*cinematográfica.*rolar.*recomendar/)
  for (const movimento of ['tradicional', 'cinematográfica', 'híbrida']) {
    const retorno = await comecar({ movimento }, true)
    assert.doesNotMatch(retorno.perguntas.join(' '), /prefere uma loja/)
  }
  assert.equal(chamadas.length, 0)
  assert.match(ler('references/estilos.md'), /Belaqui.*Biolara.*Panta Burguer.*Água Viva/)
  const prompt = spawnSync(process.execPath, [cli, 'prompt-cinema'], { encoding: 'utf8' })
  assert.equal(prompt.stdout.trim(), ler('references/cinema.md').trim())
})
