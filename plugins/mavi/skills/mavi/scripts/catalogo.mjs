import { catalogo, chamar, exigir, ferramentas, idValido, objeto, resumo } from './servico.mjs'

const leituras = new Set([
  'listar_produtos',
  'buscar_produtos',
  'ver_produto',
  'listar_categorias',
  'listar_taxonomias',
  'estatisticas_catalogo',
])
const campos =
  'sku nome preco preco_promocional resumo descricao categorias marca tags estoque peso_gramas comprimento_cm largura_cm altura_cm motivo'
const escritas = {
  propor_criacao_produto: campos,
  propor_edicao_produto: campos + ' remover_promocao',
  propor_ativacao_produtos: 'acao skus motivo',
  propor_imagem_produto: 'sku arquivos motivo',
  propor_galeria_produto: 'sku acao ordem midia alt motivo',
  propor_taxonomia: 'tipo acao nome categoria_mae descricao motivo',
}
const texto = (x) => typeof x === 'string' && x.trim() !== '' && x === x.trim()
const lista = (x) => Array.isArray(x) && x.length > 0
export const sku = (x) => texto(x) && x.length <= 120 && !/[\s,\u0000-\u001f]/u.test(x)
export const normal = (x) =>
  String(x ?? '')
    .trim()
    .normalize('NFKC')
    .toUpperCase()
const listaUnica = (itens, teste) =>
  lista(itens) && itens.every(teste) && new Set(itens.map(normal)).size === itens.length
const dinheiro = (x) =>
  Number.isFinite(x) && x >= 0 && Number.isSafeInteger(Math.round(x * 100)) && Math.round(x * 100) / 100 === x
const dimensoes = ['peso_gramas', 'comprimento_cm', 'largura_cm', 'altura_cm']

export function indice(produtos) {
  const mapa = new Map()
  for (const p of produtos) {
    exigir(
      objeto(p) && (p.variacoes === undefined || Array.isArray(p.variacoes)),
      'Destino incompleto. Confira produtos e variações.',
    )
    for (const item of [p, ...(p.variacoes ?? [])]) {
      exigir(
        objeto(item) && texto(item.sku) && (item.chaveExterna == null || texto(item.chaveExterna)),
        'Destino sem SKU confiável ou com referência inválida. Confira antes de importar.',
      )
      const k = normal(item.sku)
      const encontrados = mapa.get(k) ?? []
      encontrados.push({ produto: p, item, variacao: item !== p })
      mapa.set(k, encontrados)
    }
  }
  return mapa
}

// Simulação local. Não transforma registros existentes em edições implícitas.
export function conciliar(entrada, produtos) {
  exigir(Array.isArray(entrada) && Array.isArray(produtos), 'Informe listas JSON de produtos.')
  const mapa = indice(produtos),
    contagem = new Map()
  const externos = new Map(),
    chaves = new Map()
  for (const p of produtos)
    for (const v of [p, ...(p.variacoes ?? [])]) {
      if (!v.chaveExterna) continue
      externos.set(v.chaveExterna, [...(externos.get(v.chaveExterna) ?? []), v.sku])
    }
  for (const p of entrada) {
    exigir(objeto(p), 'Cada linha precisa ser um produto.')
    exigir(p.variacoes === undefined || Array.isArray(p.variacoes), 'A lista de variações está incompleta.')
    for (const item of [p, ...(p.variacoes ?? [])]) {
      exigir(
        objeto(item) && (item === p || item.variacoes === undefined),
        'Confira os dados de cada variação.',
      )
      const k = normal(item.sku)
      contagem.set(k, (contagem.get(k) ?? 0) + 1)
      if (item.chaveExterna) chaves.set(item.chaveExterna, (chaves.get(item.chaveExterna) ?? 0) + 1)
    }
  }
  const linhas = entrada.map((p) => {
    const k = normal(p.sku),
      achados = mapa.get(k) ?? [],
      atual = achados[0]
    const problemas = []
    if (!sku(p.sku)) problemas.push('SKU ausente ou ambíguo')
    if (contagem.get(k) > 1 || achados.length > 1) problemas.push('SKU duplicado')
    if (atual && atual.item.sku !== p.sku) problemas.push('Confira grafia do SKU')
    if (atual?.variacao) problemas.push('SKU de variação. Preserve o vínculo com o produto')
    if (atual?.produto.variacoes?.length && !atual.variacao)
      problemas.push('Produto variável. Conferir cada opção')
    if (p.chaveExterna != null && !texto(p.chaveExterna)) problemas.push('Referência externa inválida')
    if (p.chaveExterna) {
      if (chaves.get(p.chaveExterna) > 1) problemas.push('Referência externa duplicada na origem')
      const ids = externos.get(p.chaveExterna) ?? []
      if (
        ids.length > 1 ||
        (ids.length === 1 && ids[0] !== p.sku) ||
        (atual && atual.item.chaveExterna !== p.chaveExterna)
      )
        problemas.push('Conflito entre referência externa e SKU')
    }
    if (!texto(p.nome)) problemas.push('Nome ausente')
    if (!idValido(p.precoCentavos)) problemas.push('Preço de venda inválido em centavos')
    if (!listaUnica(p.categorias, texto)) problemas.push('Conferir categorias')
    if (p.tipo !== 'fisico' && p.tipo !== 'digital') problemas.push('Informe fisico ou digital')
    if (p.tipo === 'fisico' && ![p.pesoGramas, p.comprimentoCm, p.larguraCm, p.alturaCm].every(idValido))
      problemas.push('Faltam peso ou medidas da embalagem')
    if (p.tipo === 'digital' && !atual) problemas.push('Configure o produto digital no painel')
    if (p.estoque !== undefined && (!Number.isSafeInteger(p.estoque) || p.estoque < 0))
      problemas.push('Estoque inválido')
    if (p.variacoes !== undefined && (!Array.isArray(p.variacoes) || p.variacoes.length))
      problemas.push('Revisar variações antes de importar')
    const acao = problemas.length ? 'revisar' : atual ? 'preservar' : 'novo-inativo'
    const antes = atual
      ? {
          id: atual.produto.id,
          nome: atual.produto.nome,
          precoCentavos: atual.item.precoCentavos,
          ativo: atual.item.ativo,
        }
      : null
    return {
      sku: p.sku,
      nome: p.nome,
      precoCentavos: p.precoCentavos,
      categorias: p.categorias,
      pesoGramas: p.pesoGramas,
      antes,
      acao,
      problemas,
    }
  })
  return { total: linhas.length, pendentes: linhas.filter((x) => x.problemas.length).length, linhas }
}

export function validarAcao(nome, a) {
  exigir(
    Object.hasOwn(escritas, nome) &&
      objeto(a) &&
      Object.keys(a).every((k) => escritas[nome].split(' ').includes(k)),
    'Ferramenta ou campo fora do escopo de edição.',
  )
  for (const k of ['nome', 'marca', 'motivo', 'descricao', 'resumo', 'categoria_mae'])
    if (k in a) exigir(texto(a[k]), 'Informe texto não vazio.')
  for (const k of ['descricao', 'resumo'])
    if (a[k])
      exigir(
        !/<(?!\/?(?:p|h[2-4]|ul|ol|li|strong|em|table|thead|tbody|tr|th|td|br)\s*\/?>)/iu.test(a[k]),
        'Use HTML simples, sem atributos ou elementos interativos.',
      )
  if (nome === 'propor_taxonomia') {
    exigir(
      a.acao === 'criar' && ['categoria', 'marca', 'tag'].includes(a.tipo) && texto(a.nome),
      'Somente criação de categoria, marca ou tag.',
    )
    exigir(
      a.tipo === 'categoria' || !('categoria_mae' in a || 'descricao' in a),
      'Campos exclusivos de categoria.',
    )
    return
  }
  if (nome === 'propor_ativacao_produtos') {
    exigir(
      ['ativar', 'desativar'].includes(a.acao) && listaUnica(a.skus, sku) && a.skus.length <= 200,
      'Indique a ação e de 1 a 200 SKUs distintos. Filtros coletivos não são aceitos.',
    )
    return
  }
  exigir(sku(a.sku), 'Use um SKU exato.')
  if (nome === 'propor_imagem_produto')
    exigir(listaUnica(a.arquivos, idValido), 'Indique apenas IDs distintos da biblioteca autorizada.')
  if (nome === 'propor_galeria_produto')
    exigir(
      (a.acao === 'alt' && idValido(a.midia) && texto(a.alt) && !a.ordem) ||
        (a.acao === 'reordenar' && listaUnica(a.ordem, idValido) && !a.midia && !a.alt),
      'Use alt ou reordenar. Exclusão não é suportada.',
    )
  if (nome === 'propor_criacao_produto')
    exigir(
      texto(a.nome) && dinheiro(a.preco) && a.preco > 0,
      'Informe nome e preço em reais, com até duas casas decimais.',
    )
  if (nome === 'propor_edicao_produto')
    exigir(
      Object.keys(a).some((x) => !['sku', 'motivo'].includes(x)),
      'Nada para editar.',
    )
  if ('remover_promocao' in a)
    exigir(
      a.remover_promocao === true && !('preco_promocional' in a),
      'Remoção de promoção inválida ou conflitante.',
    )
  if ('preco' in a && 'preco_promocional' in a)
    exigir(a.preco_promocional < a.preco, 'A promoção deve ser inferior ao preço.')
  for (const campo of ['preco', 'preco_promocional'])
    if (campo in a) exigir(dinheiro(a[campo]) && a[campo] > 0, 'Preço inválido. Use reais.')
  for (const campo of dimensoes)
    if (campo in a) exigir(idValido(a[campo]), 'Use gramas e centímetros inteiros positivos.')
  if ('estoque' in a) exigir(Number.isSafeInteger(a.estoque) && a.estoque >= 0, 'Estoque inválido.')
  for (const k of ['categorias', 'tags'])
    if (k in a) exigir(listaUnica(a[k], texto), 'Lista inválida. Esses campos substituem os vínculos atuais.')
}

export async function descobrir() {
  return (await ferramentas()).filter((t) => leituras.has(t.name) || Object.hasOwn(escritas, t.name))
}
function ferramenta(tools, nome, args, leitura) {
  const t = tools.find((x) => x.name === nome)
  exigir(
    objeto(args) &&
      t &&
      t.annotations?.readOnlyHint === leitura &&
      (leitura ? leituras.has(nome) : Object.hasOwn(escritas, nome)),
    'Operação indisponível nesta loja ou fora do escopo.',
  )
  exigir(
    Object.keys(args).every((k) => Object.hasOwn(t.inputSchema?.properties ?? {}, k)) &&
      (t.inputSchema?.required ?? []).every((k) => Object.hasOwn(args, k)),
    'Campos incompatíveis com o contrato atual. Consulte ferramentas.',
  )
  return t
}
export async function ler(nome, args) {
  ferramenta(await descobrir(), nome, args, true)
  return chamar(nome, args)
}
async function estado(tools, nome, a) {
  if (nome === 'propor_taxonomia') {
    const params = { tipo: a.tipo + 's' }
    ferramenta(tools, 'listar_taxonomias', params, true)
    return chamar('listar_taxonomias', params)
  }
  const mapa = indice(await catalogo())
  if (nome === 'propor_criacao_produto') {
    exigir(!mapa.has(normal(a.sku)), 'SKU já cadastrado. Confira o produto ou a variação existente.')
    return null
  }
  const itens = (a.skus ?? [a.sku]).map((s) => {
    const candidatos = mapa.get(normal(s))
    exigir(
      candidatos?.length === 1 && !candidatos[0].variacao && candidatos[0].item.sku === s,
      'SKU ausente, de variação ou ambíguo. Operação interrompida.',
    )
    exigir(
      !candidatos[0].produto.variacoes?.length,
      'Produto variável. Confira o pai, as opções e os preços no painel.',
    )
    return candidatos[0].produto
  })
  if (nome === 'propor_ativacao_produtos') return itens
  const params = { sku: a.sku }
  ferramenta(tools, 'ver_produto', params, true)
  return { item: itens[0], ficha: await chamar('ver_produto', params) }
}

export async function propor(loja, nome, args, aprovacao) {
  validarAcao(nome, args)
  const tools = await descobrir()
  const ferramentaAtual = ferramenta(tools, nome, args, false)
  const antes = await estado(tools, nome, args)
  const previa = { loja, nome, args, antes, aviso: ferramentaAtual.description }
  const confirmacao = resumo([previa, ferramentaAtual.inputSchema])
  if (aprovacao === undefined)
    return {
      ...previa,
      confirmacao,
      efeito: 'Apenas conferência local. A chamada posterior pode gravar na hora.',
    }
  exigir(aprovacao === confirmacao, 'A loja, os dados ou a permissão mudaram. Gere uma nova conferência.')
  const resultado = await chamar(nome, args)
  const d = resultado.dados
  const situacao = d?.naoAplicadas?.length
    ? 'revisar'
    : d?.aplicadas > 0
      ? 'aplicacao-informada'
      : d?.propostas?.length
        ? 'proposta'
        : 'conferir-no-painel'
  const releitura = {}
  if (d?.aplicadas > 0) {
    try {
      if (nome === 'propor_criacao_produto') {
        const encontrados = indice(await catalogo()).get(normal(args.sku)) ?? []
        exigir(
          encontrados.length === 1 &&
            !encontrados[0].variacao &&
            encontrados[0].item.sku === args.sku &&
            encontrados[0].item.ativo === false,
          'Criação não confirmada.',
        )
        releitura.item = encontrados[0].item
      } else releitura.depois = await estado(tools, nome, args)
    } catch {
      throw new Error(
        'O servidor informou aplicação, mas a releitura falhou. Confira no painel sem repetir a operação.',
      )
    }
  }
  return { loja, situacao, resultado, releitura }
}
