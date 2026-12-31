import { lstatSync, readdirSync, readFileSync, mkdirSync, writeFileSync, cpSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { arquivoJSON, exigir, idValido, requisicao, resumo } from './servico.mjs'
import { fotosCinema, conferirCenas, incluirMovimento, validarCenas } from './movimento.mjs'

const API = '/api/v1/tema'
const pastas = {
  layouts: /\.liquid$/,
  paginas: /\.json$/,
  secoes: /\.(?:liquid|schema\.json)$/,
  blocos: /\.(?:liquid|schema\.json)$/,
  trechos: /\.liquid$/,
  estilos: /\.scss$/,
  assets: /\.(?:png|jpg|webp|woff2|js)$/,
}
function permitido(path) {
  if (path === 'tema.json') return true
  const [dir, file, ...extra] = path.split('/')
  return (
    !extra.length &&
    Object.hasOwn(pastas, dir) &&
    /^[_a-z0-9-][a-z0-9_.-]*$/i.test(file ?? '') &&
    !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(file) &&
    pastas[dir].test(file)
  )
}
function conferirArquivos(arquivos) {
  exigir(
    Array.isArray(arquivos) && arquivos.length <= 500 && arquivos.some((x) => x.caminho === 'tema.json'),
    'Pacote sem manifesto ou com mais de 500 arquivos.',
  )
  const vistos = new Set(),
    json = new Map()
  let total = 0
  for (const { caminho, base64 } of arquivos) {
    exigir(
      typeof caminho === 'string' && permitido(caminho) && !vistos.has(caminho.toLowerCase()),
      'Caminho de tema inválido ou duplicado.',
    )
    vistos.add(caminho.toLowerCase())
    const bytes = Buffer.from(base64, 'base64')
    exigir(bytes.toString('base64') === base64, 'Arquivo inválido.')
    total += bytes.length
    exigir(total <= 20 * 1024 * 1024, 'Tema maior que 20 MiB.')
    if (!/\.(png|jpg|webp|woff2)$/.test(caminho)) {
      exigir(bytes.length <= (caminho.endsWith('.js') ? 1024 : 256) * 1024, 'Arquivo de texto grande demais.')
      const texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      exigir(
        !/(?:mavi_[a-z0-9_-]{24,}|-----BEGIN [^-]*PRIVATE KEY|authorization\s*:\s*bearer\s+|previa_tema=)/i.test(
          texto,
        ),
        'Possível segredo no tema. Interrompido.',
      )
      if (caminho.endsWith('.json')) {
        try {
          json.set(caminho, JSON.parse(texto))
        } catch {
          throw new Error('JSON inválido em ' + caminho)
        }
      }
    }
  }
  const manifesto = json.get('tema.json')
  exigir(
    manifesto?.formato === 1 &&
      typeof manifesto.nome === 'string' &&
      manifesto.nome.trim() &&
      typeof manifesto.versao === 'string' &&
      manifesto.versao.trim() &&
      Array.isArray(manifesto.opcoes),
    'Manifesto inválido. Confira formato, nome, versão e opções do tema.',
  )
  const caminhos = new Set(arquivos.map((a) => a.caminho))
  exigir(caminhos.has('estilos/tema.scss'), 'Falta estilos/tema.scss.')
  for (const [caminho, pagina] of json) {
    if (caminho.startsWith('paginas/'))
      exigir(
        typeof pagina?.layout === 'string' && caminhos.has('layouts/' + pagina.layout + '.liquid'),
        'Layout ausente em ' + caminho,
      )
  }
  for (const caminho of caminhos) {
    if (!/^(?:secoes|blocos)\//.test(caminho)) continue
    const par = caminho.endsWith('.liquid')
      ? caminho.replace(/\.liquid$/, '.schema.json')
      : caminho.replace(/\.schema\.json$/, '.liquid')
    exigir(caminhos.has(par), 'Falta ' + par + '.')
  }
  return arquivos
}
export function lerTema(pasta) {
  const arquivos = []
  let total = 0
  function ler(dir) {
    const base = join(pasta, dir)
    exigir(lstatSync(base).isDirectory(), 'A pasta não pode ser um link.')
    for (const item of readdirSync(base, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name, 'en'),
    )) {
      const caminho = dir ? dir + '/' + item.name : item.name
      if (item.isDirectory() && !dir && Object.hasOwn(pastas, item.name)) {
        ler(item.name)
        continue
      }
      exigir(
        item.isFile() && permitido(caminho),
        'Mantenha no tema apenas os arquivos aceitos, sem atalhos ou links.',
      )
      const origem = join(pasta, caminho)
      const info = lstatSync(origem)
      total += info.size
      exigir(
        info.isFile() && info.nlink === 1 && arquivos.length < 500 && total <= 20 * 1024 * 1024,
        'Limite do tema excedido ou arquivo compartilhado.',
      )
      arquivos.push({ caminho, base64: readFileSync(origem, 'base64') })
    }
  }
  ler('')
  return conferirArquivos(arquivos)
}
const local = (destino, origem) => {
  exigir(typeof destino === 'string' && destino.trim(), 'Escolha uma pasta nova.')
  mkdirSync(destino, { mode: 0o700 })
  writeFileSync(join(destino, 'origem.json'), JSON.stringify(origem, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  })
  return join(destino, 'tema')
}
export function iniciar(destino, animado = false, cenas) {
  if (cenas !== undefined) {
    exigir(animado, 'O mapa exige o modelo animado.')
    validarCenas(cenas)
  }
  const modelo = fileURLToPath(new URL('../assets/tema/', import.meta.url))
  lerTema(modelo)
  const pasta = local(destino, { novo: true, cenas })
  cpSync(modelo, pasta, { recursive: true, force: false, errorOnExist: true })
  if (animado) incluirMovimento(pasta, cenas)
  return {
    pasta,
    arquivos: lerTema(pasta).length,
    ...(animado
      ? {
          movimento: 'CSS com movimento reduzido',
          ...(cenas && fotosCinema(cenas).length ? { imagensParaAdicionarEmAssets: fotosCinema(cenas) } : {}),
          videos:
            cenas?.inicio || cenas?.produtos.some((p) => p.chave)
              ? 'Conferir mídias e chaves no painel'
              : 'Sem vídeos',
        }
      : {}),
    estado: 'Novo tema local. Nenhum envio.',
  }
}
export async function versoes() {
  const { versoes } = await requisicao(API + '/versoes')
  exigir(
    Array.isArray(versoes) &&
      versoes.every(
        (v) => idValido(v.id) && typeof v.publicada === 'boolean' && typeof v.rascunho === 'boolean',
      ),
    'Formato de versões incompatível.',
  )
  const id = (k) => {
    const encontrados = versoes.filter((v) => v[k])
    exigir(encontrados.length <= 1, 'Mais de uma versão de referência.')
    return encontrados[0]?.id ?? null
  }
  return { rascunho: id('rascunho'), publicada: id('publicada') }
}
async function baixar(estado, esperada) {
  const v = await requisicao(API + '?estado=' + estado)
  exigir(
    idValido(esperada) && v.versaoId === esperada && typeof v.hashPacote === 'string' && v.hashPacote,
    'Versão mudou. Confira o histórico.',
  )
  conferirArquivos(v.arquivos)
  return v
}
export async function extrair(loja, destino) {
  const atual = await versoes()
  exigir(atual.rascunho || atual.publicada, 'Ainda não há tema. Use iniciar em uma pasta nova.')
  const v = await baixar(atual.rascunho ? 'rascunho' : 'publicada', atual.rascunho ?? atual.publicada)
  const pasta = local(destino, { loja, ...atual, hashPacote: v.hashPacote })
  mkdirSync(pasta)
  for (const { caminho, base64 } of v.arquivos) {
    if (caminho.includes('/')) mkdirSync(join(pasta, caminho.split('/')[0]), { recursive: true })
    writeFileSync(join(pasta, caminho), Buffer.from(base64, 'base64'), { flag: 'wx' })
  }
  return { loja, pasta, ...atual, arquivos: v.arquivos.length }
}
export async function rascunho(loja, destino, aprovacao) {
  exigir(lstatSync(destino).isDirectory(), 'Selecione uma pasta local.')
  const origem = arquivoJSON(join(destino, 'origem.json'))
  const atual = await versoes()
  const novo = !atual.rascunho && !atual.publicada
  exigir(
    novo
      ? origem.novo === true
      : origem.loja?.tenantId === loja.tenantId &&
          origem.loja?.origem === loja.origem &&
          origem.rascunho === atual.rascunho &&
          origem.publicada === atual.publicada,
    'A origem diverge da loja ou da versão atual. Baixe para outra pasta e reconcilie as mudanças.',
  )
  const arquivos = lerTema(join(destino, 'tema'))
  if (origem.cenas !== undefined) await conferirCenas(origem.cenas, loja, arquivos)
  const anterior = novo
    ? null
    : await baixar(atual.rascunho ? 'rascunho' : 'publicada', atual.rascunho ?? atual.publicada)
  exigir(novo || anterior.hashPacote === origem.hashPacote, 'Rascunho mudou. Baixe de novo.')
  const mapa = new Map(anterior?.arquivos.map((x) => [x.caminho, x.base64]))
  const alterados = []
  for (const { caminho, base64 } of arquivos) {
    if (mapa.get(caminho) !== base64) alterados.push(caminho)
    mapa.delete(caminho)
  }
  const validacao = await requisicao(API + '/validar', { arquivos })
  exigir(
    validacao.ok === true && typeof validacao.hashPacote === 'string' && validacao.hashPacote,
    'Validação remota não confirmada.',
  )
  const plano = {
    acao: 'salvar-rascunho',
    loja,
    ...atual,
    alterados,
    removidos: [...mapa.keys()],
    hashPacote: validacao.hashPacote,
  }
  const confirmacao = resumo(plano)
  if (aprovacao === undefined) return { ...plano, confirmacao }
  exigir(
    aprovacao === confirmacao && alterados.length + mapa.size > 0,
    'Não há mudança ou a validação expirou.',
  )
  let backup = null
  if (atual.rascunho) {
    const b = await requisicao(API + '/backups', { nome: 'antes-da-edicao-' + atual.rascunho })
    exigir(idValido(b.versaoId), 'Backup não confirmado. Interrompido.')
    backup = b.versaoId
  }
  const envio = await requisicao(API, { versaoOrigem: atual.rascunho, arquivos })
  exigir(
    idValido(envio.versaoId) && envio.hashPacote === plano.hashPacote,
    'Envio incerto. Confira o histórico antes de repetir.',
  )
  const depois = await versoes()
  exigir(
    depois.rascunho === envio.versaoId && depois.publicada === atual.publicada,
    'O estado mudou. Confira as versões da loja.',
  )
  const relido = await baixar('rascunho', envio.versaoId)
  exigir(relido.hashPacote === plano.hashPacote, 'Divergência no rascunho. Interrompido.')
  return { loja, ...depois, backup, proximo: 'Abra Ver como fica no painel e valide a loja e o layout.' }
}
export async function publicar(loja, id, aprovacao) {
  const atual = await versoes()
  exigir(
    idValido(id) && id === atual.rascunho && id !== atual.publicada,
    'Informe o rascunho atual, diferente da versão publicada.',
  )
  const v = await baixar('rascunho', id)
  const plano = { acao: 'publicar', loja, ...atual, hashPacote: v.hashPacote }
  const confirmacao = resumo(plano)
  if (aprovacao === undefined) return { ...plano, confirmacao }
  exigir(aprovacao === confirmacao, 'Publicação não corresponde à revisão. Confira de novo.')
  const resultado = await requisicao(API + '/publicar', { versaoId: id })
  exigir(
    resultado.versaoId === id && (await versoes()).publicada === id,
    'Publicação incerta. Confira o painel sem repetir.',
  )
  const relido = await baixar('publicada', id)
  exigir(relido.hashPacote === v.hashPacote, 'Conteúdo publicado divergente. Confira o histórico.')
  return { ...plano, confirmadaNaAPI: true, proximo: 'Confira no navegador a vitrine pública, sem prévia.' }
}
