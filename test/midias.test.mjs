import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { iniciar, rascunho, lerTema } from '../plugins/mavi/skills/mavi/scripts/tema.mjs'
import { validarCenas } from '../plugins/mavi/skills/mavi/scripts/movimento.mjs'
import { foto } from '../plugins/mavi/skills/mavi/scripts/foto.mjs'
import { resumo } from '../plugins/mavi/skills/mavi/scripts/servico.mjs'

const exemplos = new URL('../plugins/mavi/skills/mavi/assets/exemplo/', import.meta.url)
const mapa = () => JSON.parse(readFileSync(new URL('cenas.json', exemplos)))
const { tenantId, origem } = mapa()
const loja = { tenantId, origem }
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)
const anterior = process.env.MAVI_CHAVE
const original = globalThis.fetch
let dir, projeto, imagem, rede, produtos, urlImagem
const ler = (pasta, caminho) => readFileSync(join(pasta, caminho), 'utf8')
const envios = () => rede.filter(([rota]) => rota === '/api/v1/imagens')
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mavi-midias-'))
  projeto = join(dir, 'ensaio')
  imagem = join(dir, 'nome-pessoal.png')
  writeFileSync(imagem, png)
  rede = []
  produtos = mapa().produtos.map(({ sku, slug }, i) => ({ id: i + 1, sku, slug, variacoes: [] }))
  urlImagem = '/midia/42/' + randomUUID() + '.png'
  process.env.MAVI_CHAVE = randomUUID()
  globalThis.fetch = async (url, init) => {
    assert.equal(url.origin, 'https://mavi.grupomali.com.br')
    assert.equal(init.redirect, 'error')
    rede.push([url.pathname, init.method, url.search, init.headers['Content-Type'], init.body])
    switch (url.pathname) {
      case '/api/v1/produtos':
        return Response.json({ total: produtos.length, pagina: 1, porPagina: 100, dados: produtos })
      case '/api/v1/imagens':
        return Response.json({ arquivoId: 71, url: urlImagem }, { status: 201 })
      case '/api/v1/tema/versoes':
        return Response.json({ versoes: [] })
      case '/api/v1/tema/validar':
        return Response.json({ ok: true, hashPacote: resumo(JSON.parse(init.body).arquivos) })
      default:
        throw Error('Solicitação inesperada')
    }
  }
})
afterEach(() => {
  globalThis.fetch = original
  if (anterior === undefined) delete process.env.MAVI_CHAVE
  else process.env.MAVI_CHAVE = anterior
  rmSync(dir, { recursive: true, force: true })
})

test('o tema estático permanece intacto e a animação sem vídeos dispensa rede e scripts', () => {
  const estatico = iniciar(join(dir, 'estatico'))
  const animado = iniciar(projeto, true)
  assert.equal(estatico.arquivos, 19)
  assert.equal(animado.arquivos, estatico.arquivos)
  const referencia = lerTema(estatico.pasta)
  assert.deepEqual(
    lerTema(animado.pasta).filter((x) => x.caminho !== 'estilos/tema.scss'),
    referencia.filter((x) => x.caminho !== 'estilos/tema.scss'),
  )
  assert.ok(!referencia.some((x) => x.caminho.endsWith('.js')))
  assert.doesNotMatch(ler(estatico.pasta, 'estilos/tema.scss'), /origem-entrada/)
  const css = ler(animado.pasta, 'estilos/tema.scss')
  assert.match(css, /prefers-reduced-motion: no-preference/)
  assert.match(css, /prefers-reduced-motion: reduce/)
  assert.match(css, /focus-visible/)
  assert.equal(rede.length, 0)
})

test('insere uma campanha e vídeos por slug sem incluir a ficha no pacote do tema', async () => {
  const { pasta } = iniciar(projeto, true, mapa())
  const inicio = ler(pasta, 'secoes/inicio.liquid')
  const produto = ler(pasta, 'secoes/produto.liquid')
  assert.equal(inicio.match(/componente 'video'/g)?.length, 1)
  assert.ok(inicio.includes("'oficina-de-papel'"))
  assert.match(produto, /case produto\.slug/)
  assert.match(produto, /when 'caderno'.*'costura-do-caderno'/)
  assert.match(produto, /when 'bloco-sem-pauta'.*'destacar-uma-folha'/)
  assert.equal(produto.match(/componente 'video'/g)?.length, 2)
  assert.doesNotMatch(produto, /EX-01|papelaria\.example|<video|<script/)
  assert.equal(rede.length, 0)
  assert.ok((await rascunho(loja, projeto)).confirmacao)
  assert.deepEqual(
    rede.map(([rota]) => rota),
    ['/api/v1/tema/versoes', '/api/v1/produtos', '/api/v1/tema/validar'],
  )
})

test('recusa mapa ambíguo, chave com código, SKU vazio ou mais de 20 vídeos antes de criar pasta', () => {
  const p = mapa().produtos[0]
  for (const invalido of [
    { ...mapa(), inicio: "x' %}" },
    { ...mapa(), inicio: p.chave },
    { ...mapa(), inicio: 'x'.repeat(41) },
    { ...mapa(), url: 'https://outra.example' },
    { ...mapa(), tenantId: 0 },
    { ...loja, produtos: [] },
    { ...mapa(), produtos: [p, { sku: 'ex-01', slug: 'outro', chave: 'outro' }] },
    { ...mapa(), produtos: [{ ...p, slug: '../outro' }] },
    { ...mapa(), produtos: [{ ...p, sku: ' ' }] },
    {
      ...mapa(),
      produtos: Array.from({ length: 20 }, (_, i) => ({ sku: 'S' + i, slug: 'p' + i, chave: 'v' + i })),
    },
  ]) {
    assert.throws(() => iniciar(projeto, true, invalido))
    assert.ok(!existsSync(projeto))
  }
  assert.doesNotThrow(() => validarCenas({ ...loja, produtos: [], inicio: 'campanha' }))
  assert.equal(rede.length, 0)
})

test('confere a loja, a chave gerada e o SKU real antes de transmitir um tema novo', async () => {
  const { pasta } = iniciar(projeto, true, mapa())
  await assert.rejects(rascunho({ ...loja, tenantId: 43 }, projeto), /outra loja/)
  produtos[0].slug = 'outro'
  await assert.rejects(rascunho(loja, projeto), /SKU/)
  produtos[0].slug = 'caderno'
  produtos[1].variacoes.push({ sku: 'ex-01' })
  await assert.rejects(rascunho(loja, projeto), /SKU/)
  produtos[1].variacoes = []
  const arquivo = 'secoes/produto.liquid'
  writeFileSync(join(pasta, arquivo), ler(pasta, arquivo).replace('costura-do-caderno', 'video-errado'))
  await assert.rejects(rascunho(loja, projeto), /diverge do mapa/)
  assert.ok(rede.every(([, metodo]) => metodo === 'GET'))
})

test('foto em duas etapas não usa o nome original, não grava o produto e só retorna o vínculo para propor', async () => {
  const plano = await foto(loja, 'EX-01', imagem)
  assert.equal(envios().length, 0)
  assert.doesNotMatch(JSON.stringify(plano), /nome-pessoal/)
  const r = await foto(loja, 'EX-01', imagem, plano.confirmacao)
  assert.deepEqual(r.camposParaProposta, { sku: 'EX-01', arquivos: [71] })
  assert.equal(r.url, urlImagem)
  assert.equal(rede.filter(([, metodo]) => metodo === 'POST').length, 1)
  assert.deepEqual(envios()[0], ['/api/v1/imagens', 'POST', '?nome=' + plano.nome, 'image/png', png])
  assert.match(plano.nome, /^foto-[a-f0-9]{16}\.png$/)
})

test('a autorização para a foto não vale para outro SKU, loja, cadastro ou arquivo', async () => {
  const { confirmacao } = await foto(loja, 'EX-01', imagem)
  await assert.rejects(foto(loja, 'EX-02', imagem, confirmacao), /diverge/)
  await assert.rejects(foto({ ...loja, tenantId: 88 }, 'EX-01', imagem, confirmacao), /diverge/)
  produtos[0].id = 35
  await assert.rejects(foto(loja, 'EX-01', imagem, confirmacao), /diverge/)
  produtos[0].id = 1
  writeFileSync(imagem, Buffer.concat([png, Buffer.from('novo')]))
  await assert.rejects(foto(loja, 'EX-01', imagem, confirmacao), /diverge/)
  assert.equal(envios().length, 0)
})

test('não envia formato falso, imagem acima do limite ou SKU ambíguo e não substitui variações', async () => {
  for (const s of ['EX-01,EX-02', 'EX 1', 'x'.repeat(121)]) await assert.rejects(foto(loja, s, imagem), /SKU/)
  writeFileSync(imagem, Buffer.alloc(5 * 1024 * 1024 + 1))
  await assert.rejects(foto(loja, 'EX-01', imagem), /5 MiB/)
  writeFileSync(imagem, 'arquivo com extensão incorreta')
  await assert.rejects(foto(loja, 'EX-01', imagem), /assinatura/)
  assert.equal(rede.length, 0)
  writeFileSync(imagem, png)
  produtos[0].variacoes = [{ sku: 'EX-01-B' }]
  for (const s of ['EX-01', 'EX-01-B']) await assert.rejects(foto(loja, s, imagem), /produto simples/)
  produtos[1].variacoes = [{ sku: 'ex-01' }]
  await assert.rejects(foto(loja, 'EX-01', imagem), /produto simples/)
  produtos[1].variacoes = []
  produtos[0].variacoes = [{ sku: 'ex-02' }]
  await assert.rejects(foto(loja, 'EX-02', imagem), /produto simples/)
  assert.equal(envios().length, 0)
})

test('se o retorno da biblioteca não corresponde à loja e ao formato, não tenta reenviar', async () => {
  const { confirmacao } = await foto(loja, 'EX-01', imagem)
  for (const url of [
    urlImagem.replace('42', '43'),
    urlImagem.replace('.png', '.jpg'),
    'https://outra.example/foto.png',
  ]) {
    urlImagem = url
    await assert.rejects(foto(loja, 'EX-01', imagem, confirmacao), /Confira a biblioteca/)
  }
  assert.equal(envios().length, 3)
})

const cinema = () => JSON.parse(readFileSync(new URL('cinema.json', exemplos)))
test('a montagem exige partes e foto final, permite vídeo em outro SKU e preserva a compra', async () => {
  const cenas = cinema()
  cenas.produtos.push(mapa().produtos[1])
  const { pasta, imagensParaAdicionarEmAssets: nomes } = iniciar(projeto, true, cenas)
  assert.equal(nomes.length, 5)
  assert.match(ler(pasta, 'secoes/inicio.liquid'), /cena-caderno-final/)
  const produto = ler(pasta, 'secoes/produto.liquid')
  assert.match(produto, /when 'caderno'.*Contracapa.*Miolo.*Espiral/)
  assert.match(produto, /componente 'comprar'/)
  assert.match(produto, /destacar-uma-folha/)
  await assert.rejects(rascunho(loja, projeto), /WebP/)
  for (const nome of nomes)
    writeFileSync(join(pasta, 'assets', nome), readFileSync(new URL('caderno/' + nome, exemplos)))
  produtos[0].sku = 'errado'
  await assert.rejects(rascunho(loja, projeto), /SKU/)
  produtos[0].sku = 'EX-01'
  writeFileSync(join(pasta, 'assets', nomes[0]), png)
  await assert.rejects(rascunho(loja, projeto), /WebP/)
  assert.ok(rede.every(([, metodo]) => metodo === 'GET'))
})

test('recusa camadas ambíguas ou com código antes de criar a pasta', () => {
  for (const camada of ['<script>', '{{ loja }}', 'X'.repeat(33), '../foto', null]) {
    const cenas = cinema()
    cenas.produtos[0].camadas[0] = camada
    assert.throws(() => iniciar(projeto, true, cenas))
    assert.ok(!existsSync(projeto))
  }
  const cenas = cinema()
  cenas.produtos[0].chave = 'extra'
  assert.throws(() => validarCenas(cenas))
})
