import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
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
    'Informe o ID e a origem da loja e a lista de produtos do mapa de vídeos.',
  )
  const { produtos, inicio } = cenas
  exigir(inicio === undefined || chave(inicio), 'Chave de vídeo da página inicial inválida.')
  const total = produtos.length + Number(inicio !== undefined)
  exigir(total > 0 && total <= 20, 'Use até 20 chaves por loja, incluindo as que já existem no painel.')
  for (const p of produtos)
    exigir(
      apenas(p, ['sku', 'slug', 'chave']) &&
        sku(p.sku) &&
        typeof p.slug === 'string' &&
        /^[a-z0-9][a-z0-9_-]{0,190}$/.test(p.slug) &&
        chave(p.chave),
      'Cada cena de produto exige SKU, slug canônico e chave literal do painel.',
    )
  exigir(
    unico(produtos.map((p) => normal(p.sku))) &&
      unico(produtos.map((p) => p.slug)) &&
      unico([inicio, ...produtos.map((p) => p.chave)]),
    'SKU, endereço ou vídeo repetido. Confira o vínculo de cada cena.',
  )
}

function trechosDoMapa(cenas) {
  const video = (k) => `<div class="og-filme">{% componente 'video' '${k}' %}</div>`
  const partes = []
  if (cenas.inicio) partes.push(['inicio', '  {% if categorias.size > 0 %}', '  ' + video(cenas.inicio)])
  if (cenas.produtos.length) {
    const trechos = cenas.produtos.map((p) => "    {% when '" + p.slug + "' %}" + video(p.chave))
    partes.push([
      'produto',
      '  <div class="og-sobre">',
      ['  {% case produto.slug %}', ...trechos, '  {% endcase %}'].join('\n'),
    ])
  }
  return partes
}

export async function conferirCenas(cenas, loja, arquivos) {
  validarCenas(cenas)
  exigir(
    loja.tenantId === cenas.tenantId && loja.origem === cenas.origem,
    'O mapa de vídeos pertence a outra loja.',
  )
  for (const [arquivo, , trecho] of trechosDoMapa(cenas)) {
    const secao = arquivos.find((a) => a.caminho === 'secoes/' + arquivo + '.liquid')
    const texto = secao && Buffer.from(secao.base64, 'base64').toString('utf8').replaceAll('\r\n', '\n')
    exigir(
      texto?.split(trecho).length === 2,
      'O trecho de vídeo diverge do mapa. Confira as chaves e os produtos.',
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
  for (const [arquivo, antes, trecho] of trechosDoMapa(cenas)) {
    const caminho = join(pasta, 'secoes', arquivo + '.liquid')
    const texto = readFileSync(caminho, 'utf8')
    exigir(texto.split(antes).length === 2, 'Modelo de cena incompatível.')
    writeFileSync(caminho, texto.replace(antes, trecho + '\n' + antes))
  }
}
