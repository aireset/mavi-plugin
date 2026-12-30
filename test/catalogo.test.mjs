import { test, afterEach, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { conciliar, ler, propor, validarAcao } from '../plugins/mavi/skills/mavi/scripts/catalogo.mjs'
import { catalogo, identificar, requisicao } from '../plugins/mavi/skills/mavi/scripts/servico.mjs'

const exemplo = (nome) =>
  JSON.parse(
    readFileSync(new URL('../plugins/mavi/skills/mavi/assets/exemplo/' + nome + '.json', import.meta.url)),
  )
const loja = { tenantId: 42, origem: 'https://loja.example.org' }
const sku = 'ABC01'
const produto = { id: 1, nome: 'Livro', sku, ativo: true, precoCentavos: 5080, variacoes: [] }
const original = globalThis.fetch
const leitura = ['listar_categorias', 'ver_produto']
const ferramentas = [
  ...leitura,
  'propor_criacao_produto',
  'propor_edicao_produto',
  'propor_ativacao_produtos',
  'listar_pedidos',
]
const schema = { properties: { sku: {}, nome: {}, preco: {}, acao: {}, skus: {} } }
let base, gravacoes, modo, previa, antes, tentativas
const chaveAnterior = process.env.MAVI_CHAVE
const resposta = (d) => new Response(JSON.stringify(d))
beforeEach(() => {
  process.env.MAVI_CHAVE = randomUUID()
  base = [structuredClone(produto)]
  gravacoes = tentativas = 0
  modo = 'proposta'
  previa = 'Operação sujeita a aprovação'
  antes = 'Dados atuais'
  globalThis.fetch = async (url, init) => {
    tentativas++
    assert.equal(url.origin, 'https://mavi.grupomali.com.br')
    assert.equal(init.redirect, 'error')
    assert.equal(init.headers.Authorization, 'Bearer ' + process.env.MAVI_CHAVE)
    if (url.pathname === '/api/v1/identidade') return resposta(loja)
    if (url.pathname === '/api/v1/produtos') {
      const pagina = Number(url.searchParams.get('pagina'))
      return resposta({
        pagina,
        porPagina: 100,
        total: base.length,
        dados: base.slice((pagina - 1) * 100, pagina * 100),
      })
    }
    assert.equal(url.pathname, '/api/mcp')
    const { id, method, params } = JSON.parse(init.body)
    const rpc = (result) => resposta({ jsonrpc: '2.0', id, result })
    if (method === 'tools/list')
      return rpc({
        tools: ferramentas.map((name) => ({
          name,
          description: previa,
          inputSchema: schema,
          annotations: { readOnlyHint: leitura.includes(name) },
        })),
      })
    const a = params.arguments
    if (leitura.includes(params.name)) return rpc({ content: [{ type: 'text', text: antes }] })
    gravacoes++
    if (modo === 'timeout') throw new Error('falha')
    if (modo === 'erro') return rpc({ isError: true, content: [{ type: 'text', text: 'Nada aplicado' }] })
    if (modo === 'gravado') base.push({ ...produto, id: 2, sku: a.sku, nome: a.nome, ativo: false })
    const d =
      modo === 'proposta'
        ? { propostas: [{}] }
        : { aplicadas: 1, naoAplicadas: modo === 'parcial' ? ['preço'] : [] }
    return rpc({ content: [], structuredContent: d })
  }
})
afterEach(() => {
  globalThis.fetch = original
  if (chaveAnterior === undefined) delete process.env.MAVI_CHAVE
  else process.env.MAVI_CHAVE = chaveAnterior
})
test('simula, distingue itens novos e preserva os existentes, sem chamar a rede', () => {
  const origem = exemplo('itens'),
    destino = exemplo('destino')
  const copia = structuredClone(destino)
  const plano = conciliar(origem, destino)
  assert.deepEqual(
    plano.linhas.map((x) => x.acao),
    ['preservar', 'novo-inativo', 'revisar'],
  )
  assert.equal(plano.linhas[0].antes.precoCentavos, 4790)
  assert.equal(plano.linhas[0].precoCentavos, 4990)
  assert.deepEqual(copia, destino)
  assert.equal(tentativas, 0)
})
test('não cria itens com referência ambígua, opção existente, peso ausente ou preço fracionado em centavos', () => {
  const [p] = exemplo('itens')
  const origem = [
    p,
    { ...p, sku: p.sku.toLowerCase() },
    { ...p, sku: 'V1' },
    { ...p, sku: 'B', chaveExterna: 'Ref' },
    { ...p, sku: 'C', precoCentavos: 10.3 },
    { ...p, sku: 'D', pesoGramas: null },
  ]
  const destino = [{ ...produto, chaveExterna: 'Ref', variacoes: [{ sku: 'V1', ativo: true }] }]
  assert.equal(conciliar(origem, destino).pendentes, origem.length)
})
test('opções também reservam o SKU e a referência externa durante a simulação', () => {
  const [p, q] = exemplo('itens')
  const novo = { ...q, sku: 'XX', chaveExterna: 'extV' }
  const origem = [{ ...p, variacoes: [{ sku: q.sku.toLowerCase(), chaveExterna: 'extV' }] }, q, novo]
  const plano = conciliar(origem, [])
  assert.equal(plano.pendentes, 3)
  assert.match(plano.linhas[1].problemas.join(' '), /SKU duplicado/)
  assert.match(plano.linhas[2].problemas.join(' '), /externa duplicada/)
  assert.throws(() => conciliar([{ ...p, variacoes: [null] }, q], []), /variação/)
})
test('impede preparar mudança e ativação do pai de produto com opções', async () => {
  base[0].variacoes = [{ sku: sku + '-1' }]
  await assert.rejects(propor(loja, 'propor_edicao_produto', { sku, preco: 58.4 }), /variável/)
  await assert.rejects(propor(loja, 'propor_ativacao_produtos', { acao: 'ativar', skus: [sku] }), /variável/)
  assert.equal(gravacoes, 0)
})
test('recusa loja divergente e escopos alheios ao catálogo', async () => {
  await assert.rejects(identificar('7'), /outra loja/)
  await assert.rejects(ler('listar_pedidos', {}), /indisponível/)
  await assert.rejects(ler('propor_edicao_produto', { sku }), /indisponível/)
  await assert.rejects(ler('listar_categorias', { tenantId: 1 }), /incompatíveis/)
  await assert.rejects(requisicao('https://exemplo.invalid/api/mcp'), /escopo/)
  await assert.rejects(requisicao('/api/v1/pedidos'), /escopo/)
  assert.equal(gravacoes, 0)
})
test('destino inválido e mesma referência externa em duas linhas não geram sugestões de criação', () => {
  const origem = exemplo('itens')
    .slice(0, 2)
    .map((x) => ({ ...x, chaveExterna: 'ref-1' }))
  for (const destino of [
    [null],
    [{}],
    [{ sku: 'EX-03', variacoes: {} }],
    [{ sku: 'EX-03', variacoes: [null] }],
  ]) {
    assert.throws(() => conciliar(origem, destino), /Destino/)
  }
  assert.equal(conciliar(origem, []).pendentes, 2)
})
test('lê todas as páginas e interrompe em caso de IDs repetidos', async () => {
  base = Array.from({ length: 203 }, (_, i) => ({ ...produto, id: i + 1, sku: 'P' + i }))
  assert.equal((await catalogo()).length, 203)
  base[200].id = 1
  await assert.rejects(catalogo(), /duplicado/)
})
test('recusa preço com três casas, links de mídia, filtro amplo, remoção, ativação por edição ou campos de outro tipo', () => {
  for (const [nome, a] of [
    ['propor_criacao_produto', { sku, nome: 'X', preco: 5.015 }],
    ['propor_imagem_produto', { sku, urls: ['https://example.org/a'] }],
    ['propor_ativacao_produtos', { acao: 'ativar', termo: 'x' }],
    ['propor_ativacao_produtos', { acao: 'ativar', skus: ['a', 'A'] }],
    ['propor_galeria_produto', { sku, acao: 'remover', midia: 1 }],
    ['propor_taxonomia', { acao: 'excluir', tipo: 'marca', nome: 'X' }],
    [
      'propor_taxonomia',
      { acao: 'criar', tipo: 'categoria', nome: 'X', descricao: '<script>texto</script>' },
    ],
    ['propor_edicao_produto', { sku, remover_promocao: 'false' }],
    ['propor_edicao_produto', { sku, remover_promocao: true, preco_promocional: 5 }],
    ['propor_criacao_produto', { sku, nome: 'X', preco: 10, preco_promocional: 11 }],
    ['propor_edicao_produto', { sku, ativo: true }],
    ['propor_edicao_produto', { sku, categorias: [] }],
    ['propor_edicao_produto', { sku, descricao: '<details>Texto</details>' }],
    ['propor_edicao_produto', { sku, preco: '24.90' }],
    ['propor_edicao_produto', { sku, descricao: '<p onclick="x">X</p>' }],
  ])
    assert.throws(() => validarAcao(nome, a))
})
test('piloto inativo, releitura e repetição barrada mesmo após expirar a trava do serviço', async () => {
  const nome = 'propor_criacao_produto'
  const args = { sku: 'NOVO', nome: 'Caderno', preco: 49.9 }
  const p = await propor(loja, nome, args)
  assert.equal(gravacoes, 0)
  await assert.rejects(propor(loja, nome, { ...args, preco: 24 }, p.confirmacao), /mudaram/)
  await assert.rejects(propor(loja, nome, { ...args, sku }, p.confirmacao), /cadastrado/)
  modo = 'gravado'
  const retorno = await propor(loja, nome, args, p.confirmacao)
  assert.equal(retorno.releitura.item.ativo, false)
  await assert.rejects(propor(loja, nome, args, p.confirmacao), /cadastrado/)
  assert.equal(gravacoes, 1)
})
test('travamento em edição concorrente ou mudança na forma de aplicação da chave', async () => {
  const nome = 'propor_edicao_produto'
  const args = { sku, preco: 27.9 }
  const { confirmacao } = await propor(loja, nome, args)
  const anterior = antes
  antes = 'Foto adicional'
  await assert.rejects(propor(loja, nome, args, confirmacao), /mudaram/)
  antes = anterior
  previa = 'A chave agora aplica diretamente'
  await assert.rejects(propor(loja, nome, args, confirmacao), /mudaram/)
  assert.equal(gravacoes, 0)
})
test('distingue proposta, recusa e aplicação parcial e não repete após falha incerta', async () => {
  const nome = 'propor_edicao_produto'
  const args = { sku, preco: 37.5 }
  const { confirmacao } = await propor(loja, nome, args)
  assert.equal((await propor(loja, nome, args, confirmacao)).situacao, 'proposta')
  modo = 'parcial'
  assert.equal((await propor(loja, nome, args, confirmacao)).situacao, 'revisar')
  modo = 'erro'
  await assert.rejects(propor(loja, nome, args, confirmacao), /falha/)
  modo = 'timeout'
  await assert.rejects(propor(loja, nome, args, confirmacao), /incerto/)
  assert.equal(gravacoes, 4)
})
test('rede falha fechada sem credencial e respostas não vazam o valor', async () => {
  const chave = process.env.MAVI_CHAVE
  delete process.env.MAVI_CHAVE
  await assert.rejects(identificar(), /MAVI_CHAVE/)
  assert.equal(tentativas, 0)
  process.env.MAVI_CHAVE = chave
  globalThis.fetch = async () => resposta({ nome: chave })
  assert.equal((await requisicao('/api/v1/identidade')).nome, '[oculto]')
  globalThis.fetch = async () => new Response('recusado', { status: 403 })
  await assert.rejects(identificar(), /403/)
})
