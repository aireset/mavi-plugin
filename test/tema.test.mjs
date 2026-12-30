import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, readFileSync, linkSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { extrair, iniciar, lerTema, publicar, rascunho } from '../plugins/mavi/skills/mavi/scripts/tema.mjs'
import { resumo } from '../plugins/mavi/skills/mavi/scripts/servico.mjs'

const original = globalThis.fetch
const anterior = process.env.MAVI_CHAVE
const loja = { tenantId: 42, origem: 'https://loja.example.org' }
let dir, pasta, projeto, rede, gravado, ativo, arquivos, conflito, backups
const prefixo = '/api/v1/tema'
function arquivo(nome) {
  return join(pasta, nome)
}
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'loja-ficticia-'))
  projeto = join(dir, 'projeto')
  pasta = join(projeto, 'tema')
  rede = []
  backups = 0
  arquivos = []
  gravado = null
  ativo = null
  conflito = false
  process.env.MAVI_CHAVE = randomUUID()
  globalThis.fetch = async (url, init) => {
    const path = String(url.pathname.slice(prefixo.length))
    const body = init.body ? JSON.parse(init.body) : null
    const ret = (data, status = 200) => new Response(JSON.stringify(data), { status })
    rede.push({ path, method: init.method, body })
    assert.equal(url.origin, 'https://mavi.grupomali.com.br')
    if (path === '/versoes') {
      const vs = Array.from(new Set([gravado, ativo])).filter(Boolean)
      return ret({ versoes: vs.map((id) => ({ id, rascunho: id === gravado, publicada: id === ativo })) })
    }
    if (path === '/validar') return ret({ ok: true, hashPacote: resumo(body.arquivos) })
    if (path === '/publicar') {
      assert.deepEqual(body, { versaoId: gravado })
      ativo = body.versaoId
      return ret(body)
    }
    if (path === '/backups') {
      if (!/^[\p{L}\p{N}-]{1,60}$/u.test(body.nome)) return ret({ erro: 'Nome inválido.' }, 400)
      backups++
      return ret({ versaoId: 100 + backups })
    }
    if (path === '' && !body) {
      const id = url.searchParams.get('estado') === 'publicada' ? ativo : gravado
      return ret({ versaoId: id, hashPacote: resumo(arquivos), arquivos })
    }
    if (path === '' && body) {
      if (conflito || body.versaoOrigem !== gravado) return ret({}, 409)
      gravado = (gravado ?? 0) + 1
      arquivos = body.arquivos
      return ret({ versaoId: gravado, hashPacote: resumo(arquivos), alterado: true }, 201)
    }
    return ret({}, 404)
  }
})
afterEach(() => {
  globalThis.fetch = original
  if (anterior === undefined) delete process.env.MAVI_CHAVE
  else process.env.MAVI_CHAVE = anterior
  rmSync(dir, { recursive: true, force: true })
})

test('projeto local novo tem cinco páginas, layout nativo e não sobrescreve uma versão', () => {
  const cli = fileURLToPath(new URL('../plugins/mavi/skills/mavi/scripts/mavi.mjs', import.meta.url))
  const proc = spawnSync(process.execPath, [cli, 'iniciar', projeto], { encoding: 'utf8', env: {} })
  assert.equal(proc.status, 0, proc.stderr)
  assert.throws(() => iniciar(projeto))
  const lista = lerTema(pasta)
  const paginas = lista.filter((f) => f.caminho.startsWith('paginas/'))
  assert.equal(paginas.length, 5)
  for (const p of paginas) assert.equal(JSON.parse(Buffer.from(p.base64, 'base64')).moldura, 'plataforma')
  const produto = readFileSync(arquivo('secoes/produto.liquid'), 'utf8')
  for (const c of ['comprar', 'frete']) assert.ok(produto.includes("{% componente '" + c + "' %}"))
  assert.equal(rede.length, 0)
})
test('a ficha de produto alinha a quantidade ao botão de compra sem trocar os controles nativos', () => {
  iniciar(projeto)
  const produto = readFileSync(arquivo('secoes/produto.liquid'), 'utf8')
  const estilo = readFileSync(arquivo('estilos/tema.scss'), 'utf8')
  assert.match(produto, /class="og-compra"[\s\S]*?{% componente 'comprar' %}/)
  const regra = estilo.match(/\.og-compra\s*{\s*div:has\(> input\[type="number"\]\):has\(\+ \.v-botao-compra\),\s*\.v-botao-compra\s*{([^}]+)}/)
  assert.ok(regra, 'O ajuste deve atingir apenas a quantidade ao lado do botão na ficha')
  assert.match(regra[1], /\bheight:\s*auto\b/)
  assert.match(regra[1], /min-height:\s*52px\b/)
})
test('rejeita manifesto vazio, folha principal ausente e página sem layout', () => {
  const modelo = iniciar(projeto).pasta
  const arquivo = join(modelo, 'tema.json')
  const manifesto = readFileSync(arquivo)
  writeFileSync(arquivo, '{}')
  assert.throws(() => lerTema(modelo), /Manifesto/)
  writeFileSync(arquivo, manifesto)
  const estilo = join(modelo, 'estilos', 'tema.scss')
  const scss = readFileSync(estilo)
  rmSync(estilo)
  assert.throws(() => lerTema(modelo), /tema.scss/)
  writeFileSync(estilo, scss)
  const pagina = join(modelo, 'paginas', 'inicio.json')
  writeFileSync(pagina, JSON.stringify({ ...JSON.parse(readFileSync(pagina, 'utf8')), layout: 'ausente' }))
  assert.throws(() => lerTema(modelo), /Layout/)
})
test('trava extensão indevida, segredo e arquivo vinculado', () => {
  iniciar(projeto)
  writeFileSync(arquivo('.env'), 'teste')
  assert.throws(() => lerTema(pasta), /aceitos/)
  rmSync(arquivo('.env'))
  writeFileSync(arquivo('secoes/risco.liquid'), '?previa_tema=exemplo')
  assert.throws(() => lerTema(pasta), /segredo/)
  rmSync(arquivo('secoes/risco.liquid'))
  linkSync(arquivo('secoes/inicio.liquid'), arquivo('secoes/link.liquid'))
  assert.throws(() => lerTema(pasta), /compartilhado/)
})
test('recusa pacote remoto com caminho fora do tema sem gravar nada', async () => {
  gravado = 1
  arquivos = [
    { caminho: 'tema.json', base64: 'e30=' },
    { caminho: '../fora', base64: 'YQ==' },
  ]
  await assert.rejects(extrair(loja, projeto), /Caminho/)
  assert.throws(() => mkdirSync(projeto + '/tema'), /ENOENT/)
})
test('separa validar, salvar, conferir e publicar e relê a versão publicada', async () => {
  iniciar(projeto)
  const plano = await rascunho(loja, projeto)
  assert.ok(plano.alterados.length >= 15)
  assert.equal(gravado, null)
  await assert.rejects(rascunho(loja, projeto, 'invalida'), /expirou/)
  const salvo = await rascunho(loja, projeto, plano.confirmacao)
  assert.equal(salvo.rascunho, 1)
  assert.equal(ativo, null)
  assert.equal(backups, 0)
  const previa = await publicar(loja, 1)
  assert.equal(ativo, null)
  await assert.rejects(publicar(loja, 1, plano.confirmacao), /corresponde/)
  await assert.rejects(publicar(loja, 2, previa.confirmacao), /rascunho/)
  const publico = await publicar(loja, 1, previa.confirmacao)
  assert.equal(publico.confirmadaNaAPI, true)
  assert.equal(ativo, 1)
  await assert.rejects(publicar(loja, 1, previa.confirmacao), /rascunho/)
  assert.equal(rede.filter((x) => x.path === '/publicar').length, 1)
})
test('arquivo alterado invalida conferência e conflito de versão não dispara nova tentativa', async () => {
  iniciar(projeto)
  const p = await rascunho(loja, projeto)
  writeFileSync(arquivo('estilos/tema.scss'), '.outra { color: blue }')
  await assert.rejects(rascunho(loja, projeto, p.confirmacao), /expirou/)
  const novo = await rascunho(loja, projeto)
  conflito = true
  await assert.rejects(rascunho(loja, projeto, novo.confirmacao), /409/)
  assert.equal(rede.filter((x) => x.path === '' && x.method === 'POST').length, 1)
  assert.equal(gravado, null)
})
test('baixa o pacote certo, mostra remoções e preserva o rascunho anterior com backup', async () => {
  const { pasta: base } = iniciar(join(dir, 'base'))
  arquivos = lerTema(base)
  gravado = 81
  ativo = 76
  await extrair(loja, projeto)
  rmSync(arquivo('paginas/pagina-links.json'))
  await assert.rejects(rascunho({ ...loja, tenantId: 7 }, projeto), /diverge/)
  const p = await rascunho(loja, projeto)
  assert.deepEqual(p.removidos, ['paginas/pagina-links.json'])
  assert.equal(backups, 0)
  const salvo = await rascunho(loja, projeto, p.confirmacao)
  assert.equal(backups, 1)
  assert.deepEqual(rede.find((r) => r.path === '/backups').body, { nome: 'antes-da-edicao-81' })
  assert.equal(salvo.rascunho, 82)
  assert.equal(salvo.publicada, 76)
  assert.equal(salvo.backup, 101)
  await assert.rejects(rascunho(loja, projeto, p.confirmacao), /diverge/)
})

test('preserva o rascunho se o servidor recusar o backup', async () => {
  const { pasta: base } = iniciar(join(dir, 'base'))
  arquivos = lerTema(base)
  gravado = 17
  await extrair(loja, projeto)
  rmSync(arquivo('paginas/pagina-links.json'))
  const p = await rascunho(loja, projeto)
  const api = globalThis.fetch
  globalThis.fetch = (url, init) =>
    url.pathname.endsWith('/backups') ? new Response('{}', { status: 400 }) : api(url, init)
  await assert.rejects(rascunho(loja, projeto, p.confirmacao), /400/)
  assert.equal(gravado, 17)
  assert.equal(
    rede.some((r) => r.path === '' && r.method === 'POST'),
    false,
  )
})
