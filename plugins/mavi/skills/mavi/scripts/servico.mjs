import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'

export const CENTRAL = 'https://mavi.grupomali.com.br'
export function exigir(ok, mensagem) {
  if (!ok) throw new Error(mensagem)
}
export const idValido = (n) => Number.isSafeInteger(n) && n > 0
export const objeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
export const resumo = (dado) => createHash('sha256').update(JSON.stringify(dado)).digest('hex')
export function arquivoJSON(caminho) {
  let conteudo
  try {
    const info = lstatSync(caminho)
    exigir(info.isFile() && info.size <= 8 * 1024 * 1024, '')
    conteudo = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(caminho))
    return JSON.parse(conteudo)
  } catch {
    throw new Error('Informe um arquivo JSON local em UTF-8, de até 8 MiB, sem link simbólico.')
  }
}

const erros = {
  400: 'Confira os campos enviados.',
  401: 'Chave ausente, inválida ou incompatível com esta operação.',
  403: 'Acesso negado. Confira a função habilitada, o vínculo e as permissões no painel.',
  404: 'Recurso não encontrado.',
  409: 'Conflito de versão. Releia, compare e peça uma nova aprovação.',
  413: 'O arquivo excede o limite da loja.',
  422: 'O servidor recusou os dados.',
  429: 'Limite de chamadas atingido. Confira o estado antes de continuar.',
}
export async function requisicao(rota, corpo, tipoImagem) {
  const chave = process.env.MAVI_CHAVE
  exigir(
    chave && /^[a-zA-Z0-9_-]{20,160}$/.test(chave),
    'Defina MAVI_CHAVE no ambiente privado do processo. Nunca envie o valor pelo chat.',
  )
  const url = new URL(rota, CENTRAL)
  const foto = url.pathname === '/api/v1/imagens'
  exigir(
    url.origin === CENTRAL &&
      !url.username &&
      !url.password &&
      !url.hash &&
      (foto
        ? Buffer.isBuffer(corpo) &&
          ['image/png', 'image/jpeg', 'image/webp'].includes(tipoImagem) &&
          /^\?nome=foto-[a-f0-9]{16}\.(?:jpg|png|webp)$/.test(url.search)
        : tipoImagem === undefined &&
          /^\/api\/(?:mcp$|v1\/(?:identidade|produtos|tema(?:\/(?:validar|versoes|backups|publicar))?)$)/.test(
            url.pathname,
          )),
    'Rota fora do escopo.',
  )
  const post = corpo !== undefined
  const headers = { Authorization: 'Bearer ' + chave, Accept: 'application/json, text/event-stream' }
  if (post) headers['Content-Type'] = tipoImagem ?? 'application/json'
  let res, texto
  try {
    res = await fetch(url, {
      method: post ? 'POST' : 'GET',
      headers,
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(65_000),
      body: foto ? corpo : post ? JSON.stringify(corpo) : undefined,
    })
    const limite = 30 * 1024 * 1024
    const partes = []
    let bytes = 0
    for await (const parte of res.body ?? []) {
      bytes += parte.byteLength
      exigir(bytes <= limite, '')
      partes.push(parte)
    }
    texto = Buffer.concat(partes).toString('utf8')
  } catch {
    throw new Error(
      'Falha de comunicação. Se havia gravação, o resultado é incerto. Releia a loja antes de repetir.',
    )
  }
  let dados
  try {
    dados = JSON.parse(texto.replaceAll(chave, '[oculto]'))
  } catch {}
  if (!res.ok) {
    const erro = new Error(
      'HTTP ' +
        res.status +
        '. ' +
        (erros[res.status] ?? 'Operação não confirmada. Consulte a loja antes de repetir.'),
    )
    erro.status = res.status
    if (res.status === 422 && Array.isArray(dados?.erros))
      erro.campos = dados.erros
        .slice(0, 20)
        .map(({ arquivo, linha, mensagem }) => ({ arquivo, linha, mensagem }))
    throw erro
  }
  exigir(objeto(dados), 'Resposta inválida. Confira o painel antes de repetir.')
  return dados
}
export async function identificar(esperada) {
  const { tenantId, origem } = await requisicao('/api/v1/identidade')
  exigir(
    idValido(tenantId) && typeof origem === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(origem),
    'Identidade incompleta. Confira a loja no painel.',
  )
  exigir(
    esperada === undefined || String(tenantId) === esperada,
    'A chave pertence a outra loja. Nenhuma alteração enviada.',
  )
  return { tenantId, origem }
}

let sequencia = 0
async function rpc(method, params) {
  const id = ++sequencia
  const r = await requisicao('/api/mcp', { jsonrpc: '2.0', id, method, params })
  exigir(
    r.jsonrpc === '2.0' && r.id === id && objeto(r.result) && !r.error,
    'Resposta MCP inválida. Verifique a operação no painel.',
  )
  return r.result
}
export async function ferramentas() {
  const r = await rpc('tools/list', {})
  exigir(Array.isArray(r.tools) && !r.nextCursor, 'O catálogo de ferramentas está incompleto.')
  return r.tools
}
export async function chamar(name, args) {
  const r = await rpc('tools/call', { name, arguments: args })
  const textos = r.content?.filter((x) => x.type === 'text').map((x) => x.text)
  exigir(Array.isArray(textos), 'Não foi possível interpretar a resposta. Releia o cadastro.')
  const info = { textos, dados: r.structuredContent ?? null }
  if (r.isError) {
    const e = new Error('O MCP informou uma falha. Confira o estado gravado antes de repetir.')
    e.campos = info
    throw e
  }
  return info
}

export async function catalogo() {
  let total
  const dados = [],
    ids = new Set()
  for (let pagina = 1; ; pagina++) {
    const r = await requisicao('/api/v1/produtos?pagina=' + pagina + '&porPagina=100')
    total ??= r.total
    exigir(
      Number.isSafeInteger(total) &&
        total >= 0 &&
        r.total === total &&
        r.pagina === pagina &&
        r.porPagina === 100 &&
        Array.isArray(r.dados) &&
        r.dados.length === Math.min(total - dados.length, 100),
      'Catálogo mudou ou está incompleto. Consulte de novo.',
    )
    for (const item of r.dados) {
      exigir(
        idValido(item?.id) && !ids.has(item.id) && Array.isArray(item.variacoes),
        'Item duplicado ou incompleto. Refaça a leitura.',
      )
      ids.add(item.id)
      dados.push(item)
    }
    if (dados.length === total) return dados
  }
}
