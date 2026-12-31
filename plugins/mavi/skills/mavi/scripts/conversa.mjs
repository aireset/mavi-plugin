import { exigir, identificar, idValido, objeto } from './servico.mjs'

// Cada execução começa sem estado. A ficha só indica o que já foi informado.
// Nenhum texto, caminho ou link da ficha é retransmitido.
const estilo =
  'Você prefere uma loja tradicional, com visual clean e foco no catálogo, ou cinematográfica, com animação ao rolar a página? Se quiser, posso recomendar uma opção.'
const grupos = [
  [
    ['marca', 'o nome da marca'],
    ['objetivo', 'o que deseja criar ou retomar'],
    ['dominio', 'o endereço atual ou desejado, se houver'],
  ],
  [
    ['logo', 'o logo e as cores da marca'],
    ['instagram', 'o Instagram oficial'],
    ['fontes', 'a base de informações que posso usar'],
  ],
  [
    ['catalogo', 'o catálogo (códigos, preços, estoque, peso e medidas)'],
    ['fotos', 'as fotos dos produtos e banners'],
    ['videos', 'os vídeos com suas capas'],
  ],
  [['piloto', 'um produto piloto com as etapas reais que devemos mostrar']],
]
const campos = new Set(['tenantId', 'origem', 'movimento', ...grupos.flat().map(([campo]) => campo)])

export async function comecar(ficha = {}, local = false) {
  exigir(
    objeto(ficha) && Object.keys(ficha).every((k) => campos.has(k)),
    'Use somente os campos da ficha inicial.',
  )
  const alvo = ficha.tenantId
  exigir(alvo == null || idValido(alvo), 'Confira o ID da loja no painel.')
  exigir(
    ficha.origem == null ||
      (typeof ficha.origem === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(ficha.origem)),
    'Informe a origem HTTPS já verificada ou deixe o campo nulo.',
  )
  for (const [campo] of [...grupos.flat(), ['movimento']])
    exigir(
      ficha[campo] == null || typeof ficha[campo] === 'string',
      'Preencha a ficha com texto ou deixe em branco.',
    )
  const aberturas = ['Pode confirmar', 'Pode enviar', 'Onde encontro', 'Pode indicar']
  const lista = new Intl.ListFormat('pt-BR')
  const perguntas = grupos.flatMap((grupo, i) => {
    const faltam = grupo.filter(([k]) => k !== 'movimento' && !ficha[k]?.trim()).map(([, label]) => label)
    return faltam.length ? [aberturas[i] + ' ' + lista.format(faltam) + '?'] : []
  })
  const resultado = (conexao, confirmar, loja) => ({
    conexao,
    ...(loja ? { loja } : {}),
    perguntas: [confirmar, ...(!ficha.movimento?.trim() ? [estilo] : []), ...perguntas],
    etapa: 'Conferência inicial. Nenhuma alteração enviada. Confirme o destino antes de continuar.',
  })
  if (local) return resultado('local', 'Para qual loja vamos preparar os arquivos locais?')
  if (!process.env.MAVI_CHAVE)
    return resultado('sem-chave', 'A loja já existe na Mavi? Se sim, qual loja do painel vamos conectar?')
  try {
    const loja = await identificar()
    if (
      (alvo != null && alvo !== loja.tenantId) ||
      (ficha.origem != null && ficha.origem.toLowerCase() !== loja.origem.toLowerCase())
    )
      return resultado('divergente', 'A conexão aponta para outra loja. Pode conferir a empresa no painel?')
    return resultado('identificada', 'Confirma a loja indicada para este trabalho?', loja)
  } catch (e) {
    if ([401, 403].includes(e.status))
      return resultado('acesso-negado', 'O painel está na loja correta e a conexão está autorizada?')
    return resultado(
      'nao-verificada',
      'Não consegui verificar a conexão. Podemos preparar os arquivos locais?',
    )
  }
}
