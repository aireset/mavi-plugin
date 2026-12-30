import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { indice, normal, sku as skuValido } from './catalogo.mjs'
import { catalogo, exigir, idValido, requisicao, resumo } from './servico.mjs'

function imagem(caminho) {
  const info = lstatSync(caminho)
  exigir(info.isFile() && info.nlink === 1, 'Selecione uma imagem local sem links.')
  exigir(info.size > 0 && info.size <= 5 * 1024 * 1024, 'A imagem deve ter até 5 MiB.')
  const bytes = readFileSync(caminho)
  exigir(bytes.length === info.size, 'O arquivo mudou durante a leitura.')
  const ext = extname(caminho)
    .toLowerCase()
    .replace(/^\.jpeg$/, '.jpg')
  const assinatura = bytes.subarray(0, 12).toString('hex')
  let tipo
  if (ext === '.jpg' && assinatura.startsWith('ffd8ff')) tipo = 'image/jpeg'
  if (ext === '.png' && assinatura.startsWith('89504e470d0a1a0a')) tipo = 'image/png'
  if (ext === '.webp' && /^52494646.{8}57454250$/.test(assinatura)) tipo = 'image/webp'
  exigir(tipo && bytes.length > 16, 'Selecione JPG, PNG ou WebP com assinatura compatível com a extensão.')
  const hash = createHash('sha256').update(bytes).digest('hex')
  return { bytes, tipo, nome: 'foto-' + hash.slice(0, 16) + ext, hash }
}

// O envio cria um arquivo. Associar ao SKU exige uma operação distinta.
// A substituição integral da galeria apagaria vídeos e fotos já existentes.
export async function foto(loja, sku, caminho, aprovacao) {
  exigir(skuValido(sku), 'Use o SKU exato de um produto simples.')
  const { bytes, tipo, nome, hash } = imagem(caminho)
  const itens = indice(await catalogo()).get(normal(sku))
  exigir(
    itens?.length === 1 && itens[0].produto.sku === sku && !itens[0].produto.variacoes.length,
    'Use o SKU exato de um produto simples. Confira as variações no painel.',
  )
  const plano = { loja, sku, produtoId: itens[0].produto.id, nome, tipo, tamanho: bytes.length, hash }
  const confirmacao = resumo(['enviar-foto', plano])
  if (aprovacao === undefined)
    return { ...plano, confirmacao, efeito: 'Criar um arquivo na biblioteca. A galeria continua como está.' }
  exigir(aprovacao === confirmacao, 'O destino, SKU ou arquivo diverge da conferência. Nada enviado.')
  const { arquivoId, url } = await requisicao('/api/v1/imagens?nome=' + nome, bytes, tipo)
  exigir(
    idValido(arquivoId) &&
      typeof url === 'string' &&
      url.startsWith('/midia/' + loja.tenantId + '/') &&
      /^\/midia\/\d+\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|jpeg|webp|png)$/.test(url) &&
      extname(url).replace(/^\.jpeg$/, '.jpg') === extname(nome),
    'Envio sem identificação confiável. Confira a biblioteca antes de qualquer nova ação.',
  )
  return {
    loja,
    arquivoId,
    url,
    hash,
    estado: 'Arquivo na biblioteca. Confira a imagem e autorize o vínculo separadamente.',
    camposParaProposta: { sku, arquivos: [arquivoId] },
  }
}
