import { mkdirSync, appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { indice, normal, sku } from './catalogo.mjs'
import { catalogo, exigir, idValido, objeto } from './servico.mjs'

const chave = (s) => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s)
const unico = (lista) => new Set(lista).size === lista.length
const apenas = (obj, permitidos) => objeto(obj) && Object.keys(obj).every((k) => permitidos.includes(k))

export function validarCenas(cenas) {
  exigir(
    apenas(cenas, ['tenantId', 'origem', 'inicio', 'produtos']) &&
      idValido(cenas.tenantId) &&
      typeof cenas.origem === 'string' &&
      /^https:\/\/[a-z0-9.-]+$/i.test(cenas.origem) &&
      Array.isArray(cenas.produtos),
    'Informe o ID e a origem da loja e a lista de produtos do mapa de cenas.',
  )
  const { produtos, inicio } = cenas
  exigir(inicio === undefined || chave(inicio), 'Chave de vídeo da página inicial inválida.')
  const videos = produtos.filter((p) => p?.chave !== undefined)
  const total = videos.length + Number(inicio !== undefined)
  exigir(
    (total > 0 || produtos.length > 0) && total <= 20 && produtos.length <= 60,
    'Use até 60 produtos e 20 chaves de vídeo por loja, incluindo as que já existem no painel.',
  )
  for (const p of produtos)
    exigir(
      apenas(p, ['sku', 'slug', 'chave', 'camadas']) &&
        sku(p.sku) &&
        typeof p.slug === 'string' &&
        /^[a-z0-9][a-z0-9_-]{0,190}$/.test(p.slug) &&
        (p.camadas === undefined
          ? chave(p.chave)
          : p.chave === undefined &&
            p.slug.length <= 60 &&
            Array.isArray(p.camadas) &&
            p.camadas.length >= 2 &&
            p.camadas.length <= 16 &&
            p.camadas.every(
              (nome) => typeof nome === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} .,+()-]{0,31}$/u.test(nome),
            )),
      'Cada cena de produto exige SKU, slug canônico e chave de vídeo ou 2 a 16 nomes de camadas.',
    )
  exigir(
    unico(produtos.map((p) => normal(p.sku))) &&
      unico(produtos.map((p) => p.slug)) &&
      unico([inicio, ...videos.map((p) => p.chave)]),
    'SKU, endereço ou vídeo repetido. Confira o vínculo de cada cena.',
  )
}

function trechosDoMapa(cenas) {
  const video = (k) => `<div class="og-filme">{% componente 'video' '${k}' %}</div>`
  const partes = []
  if (cenas.inicio) partes.push(['inicio', '  {% if categorias.size > 0 %}', '  ' + video(cenas.inicio)])
  const filmes = cenas.produtos.filter((p) => p.chave)
  if (filmes.length) {
    const trechos = filmes.map((p) => "    {% when '" + p.slug + "' %}" + video(p.chave))
    partes.push([
      'produto',
      '  <div class="og-sobre">',
      ['  {% case produto.slug %}', ...trechos, '  {% endcase %}'].join('\n'),
    ])
  }
  const pilhas = cenas.produtos.filter((p) => p.camadas)
  if (pilhas.length) {
    partes.push(['inicio', '  {% if categorias.size > 0 %}', palco(pilhas[0], true)])
    const casos = pilhas.map((p) => "    {% when '" + p.slug + "' %}" + palco(p, false))
    partes.push([
      'produto',
      '  <div class="og-produto">',
      ['  {% case produto.slug %}', ...casos, '  {% endcase %}', '  <div id="og-pedido"></div>'].join('\n'),
    ])
  }
  return partes
}

function palco(p, home) {
  const img = (i, classe = '') =>
    `<img class="${classe}" src="{{ 'cena-${p.slug}-${i}.webp' | asset_url }}" alt="">`
  const itens = p.camadas.map((nome, i) => '<li>' + img(i + 1) + '<span>' + nome + '</span></li>')
  const acao = home
    ? '<a href="/produto/' + p.slug + '">Ver produto</a>'
    : '<a href="#og-pedido">Ir para o pedido</a>'
  const altura = 100 + p.camadas.length * (home ? 20 : 39)
  return `<section class="og-cinema og-altura-${altura}" aria-label="Montagem do produto"><div class="og-palco"><ol class="og-pilha">${itens.join('')}</ol>${img('final', 'og-final')}${acao}</div></section>`
}

export function fotosCinema(cenas) {
  return cenas.produtos
    .filter((p) => p.camadas)
    .flatMap((p) =>
      [...p.camadas.map((_, i) => i + 1), 'final'].map((i) => 'cena-' + p.slug + '-' + i + '.webp'),
    )
}

function cinema(pasta, cenas) {
  const alturas = new Set()
  for (const p of cenas.produtos.filter((p) => p.camadas))
    for (const passo of [20, 39]) alturas.add(100 + passo * p.camadas.length)
  const css = [...alturas].map((h) => '.origem .og-altura-' + h + ' { height: ' + h + 'svh; }')
  appendFileSync(
    join(pasta, 'estilos/tema.scss'),
    '\n' + readFileSync(new URL('../assets/cinema.scss', import.meta.url), 'utf8') + '\n' + css.join('\n'),
  )
  mkdirSync(join(pasta, 'assets'), { recursive: true })
  writeFileSync(
    join(pasta, 'assets/cinema.js'),
    readFileSync(new URL('../assets/cinema.js', import.meta.url)),
  )
  const caminho = join(pasta, 'tema.json')
  const tema = JSON.parse(readFileSync(caminho, 'utf8'))
  tema.scripts = [...(tema.scripts ?? []), { arquivo: 'cinema.js' }]
  writeFileSync(caminho, JSON.stringify(tema, null, 2) + '\n')
}

export async function conferirCenas(cenas, loja, arquivos) {
  validarCenas(cenas)
  exigir(
    loja.tenantId === cenas.tenantId && loja.origem === cenas.origem,
    'O mapa de cenas pertence a outra loja.',
  )
  if (fotosCinema(cenas).length) {
    const manifesto = arquivos.find((a) => a.caminho === 'tema.json')
    const scripts = JSON.parse(Buffer.from(manifesto.base64, 'base64').toString()).scripts
    exigir(
      scripts?.some((s) => s.arquivo === 'cinema.js') &&
        arquivos.some((a) => a.caminho === 'assets/cinema.js'),
      'O tema precisa do script de montagem.',
    )
  }
  for (const nome of fotosCinema(cenas)) {
    const arquivo = arquivos.find((a) => a.caminho === 'assets/' + nome)
    const bytes = Buffer.from(arquivo?.base64 ?? '', 'base64')
    exigir(
      bytes.length > 20 &&
        bytes.toString('ascii', 0, 4) === 'RIFF' &&
        bytes.toString('ascii', 8, 12) === 'WEBP',
      'Confira a imagem WebP da montagem em assets/' + nome,
    )
  }
  for (const [arquivo, , trecho] of trechosDoMapa(cenas)) {
    const secao = arquivos.find((a) => a.caminho === 'secoes/' + arquivo + '.liquid')
    const texto = secao && Buffer.from(secao.base64, 'base64').toString('utf8').replaceAll('\r\n', '\n')
    exigir(
      texto?.split(trecho).length === 2,
      'O trecho de vídeo ou montagem diverge do mapa. Confira as chaves e os produtos.',
    )
  }
  if (!cenas.produtos.length) return
  const itens = await catalogo()
  const porCodigo = indice(itens)
  for (const p of cenas.produtos) {
    const opcoes = porCodigo.get(normal(p.sku))
    exigir(
      opcoes?.length === 1 &&
        opcoes[0].produto.sku === p.sku &&
        opcoes[0].produto.slug === p.slug &&
        itens.filter((item) => item.slug === p.slug).length === 1,
      'O SKU não coincide com o endereço do produto no catálogo. Revise as cenas.',
    )
  }
}

// Só o tema novo recebe esta opção. O mapa fica fora do Liquid e o vídeo é
// resolvido pela biblioteca da Mavi. A ficha continua completa sem o vídeo.
export function incluirMovimento(pasta, cenas) {
  const estilo = readFileSync(new URL('../assets/movimento.scss', import.meta.url), 'utf8')
  appendFileSync(join(pasta, 'estilos/tema.scss'), '\n' + estilo)
  if (!cenas) return
  if (fotosCinema(cenas).length) cinema(pasta, cenas)
  for (const [arquivo, antes, trecho] of trechosDoMapa(cenas)) {
    const caminho = join(pasta, 'secoes', arquivo + '.liquid')
    const texto = readFileSync(caminho, 'utf8')
    exigir(texto.split(antes).length === 2, 'Modelo de cena incompatível.')
    writeFileSync(caminho, texto.replace(antes, trecho + '\n' + antes))
  }
}
