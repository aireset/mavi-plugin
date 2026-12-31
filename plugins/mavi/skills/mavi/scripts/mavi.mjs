#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { arquivoJSON, catalogo, exigir, identificar } from './servico.mjs'
import { conciliar, descobrir, ler, propor } from './catalogo.mjs'
import { comecar } from './conversa.mjs'
import { foto } from './foto.mjs'
import { extrair, iniciar, lerTema, publicar, rascunho, versoes } from './tema.mjs'

const ajuda = [
  'Mavi · use Node.js 22.18 ou posterior',
  '  comecar [FICHA.json] [--local]   Confere só a identidade se houver chave. --local usa zero rede.',
  'Sem conexão',
  '  prompt   Mostra o roteiro completo da loja animada.',
  '  prompt-cinema   Mostra o roteiro de montagem por rolagem.',
  '  iniciar PASTA_NOVA',
  '  iniciar-animado PASTA_NOVA [CENAS.json]',
  '  tema-local PASTA_DO_TEMA',
  '  simular ITENS.json DESTINO.json',
  'Com a chave de uma loja no ambiente privado MAVI_CHAVE',
  '  identidade',
  '  ferramentas LOJA',
  '  conferir LOJA ITENS.json',
  '  ler LOJA FERRAMENTA [CAMPOS.json]',
  '  preparar LOJA FERRAMENTA CAMPOS.json',
  '  aplicar LOJA FERRAMENTA CAMPOS.json CONFIRMACAO',
  '  foto-preparar LOJA SKU FOTO',
  '  foto-enviar LOJA SKU FOTO CONFIRMACAO',
  '  versoes LOJA',
  '  baixar LOJA PASTA_NOVA',
  '  validar LOJA PASTA',
  '  enviar LOJA PASTA CONFIRMACAO',
  '  revisar LOJA VERSAO',
  '  publicar LOJA VERSAO CONFIRMACAO',
  'LOJA é o ID numérico conferido no painel. Preparar não executa a proposta.',
  'Cada alteração exige concordância prévia com o efeito mostrado.',
]
const aridade = {
  iniciar: 1,
  'iniciar-animado': 1,
  'foto-preparar': 3,
  'foto-enviar': 4,
  'tema-local': 1,
  simular: 2,
  identidade: 0,
  ferramentas: 1,
  conferir: 2,
  ler: 2,
  preparar: 3,
  aplicar: 4,
  versoes: 1,
  baixar: 2,
  validar: 2,
  enviar: 3,
  revisar: 2,
  publicar: 3,
}

async function executar([cmd, ...args]) {
  if (!cmd || cmd === 'ajuda' || cmd === '--help') return { ajuda }
  if ((cmd === 'prompt' || cmd === 'prompt-cinema') && !args.length) {
    const nome = cmd === 'prompt' ? 'loja-animada' : 'cinema'
    const roteiro = readFileSync(new URL('../references/' + nome + '.md', import.meta.url), 'utf8')
    return { ajuda: roteiro.trimEnd().split('\n') }
  }
  if (cmd === 'comecar') {
    const local = args.at(-1) === '--local'
    if (local) args.pop()
    exigir(args.length <= 1 && !args[0]?.startsWith('-'), 'Use comecar [FICHA.json] [--local].')
    return comecar(args.length ? arquivoJSON(args[0]) : {}, local)
  }
  exigir(
    Object.hasOwn(aridade, cmd) &&
      (args.length === aridade[cmd] ||
        (cmd === 'ler' && args.length === 3) ||
        (cmd === 'iniciar-animado' && args.length === 2)),
    'Comando ou parâmetros inválidos. Consulte ajuda.',
  )
  const [id, a, b, c] = args
  if (cmd === 'iniciar') return iniciar(id)
  if (cmd === 'iniciar-animado') return iniciar(id, true, a === undefined ? undefined : arquivoJSON(a))
  if (cmd === 'tema-local')
    return {
      arquivos: lerTema(id).length,
      estado: 'Estrutura local verificada. Validação da plataforma pendente.',
    }
  if (cmd === 'simular') return conciliar(arquivoJSON(id), arquivoJSON(a))
  if (cmd === 'identidade') return identificar()
  exigir(/^[1-9][0-9]*$/.test(id), 'Identifique a loja antes de continuar.')
  const loja = await identificar(id)
  switch (cmd) {
    case 'ferramentas':
      return { loja, ferramentas: await descobrir() }
    case 'conferir':
      return { loja, ...conciliar(arquivoJSON(a), await catalogo()) }
    case 'ler':
      return { loja, ...(await ler(a, b ? arquivoJSON(b) : {})) }
    case 'preparar':
    case 'aplicar':
      return propor(loja, a, arquivoJSON(b), c)
    case 'foto-preparar':
    case 'foto-enviar':
      return foto(loja, a, b, c)
    case 'versoes':
      return { loja, ...(await versoes()) }
    case 'baixar':
      return extrair(loja, a)
    case 'validar':
    case 'enviar':
      return rascunho(loja, a, b)
    case 'revisar':
    case 'publicar':
      exigir(/^[1-9][0-9]*$/.test(a), 'Use uma versão numérica.')
      return publicar(loja, Number(a), b)
  }
}

function saida(dados) {
  let texto = JSON.stringify(dados, null, 2)
  const segredo = process.env.MAVI_CHAVE
  if (segredo) texto = texto.replaceAll(segredo, '[oculto]')
  return texto
    .replace(/mavi_[a-z0-9_-]{24,}/gi, '[oculto]')
    .replace(/previa_tema=[^&"\s]+/gi, '[prévia oculta]')
}
try {
  const resultado = await executar(process.argv.slice(2))
  console.log(resultado.ajuda ? resultado.ajuda.join('\n') : saida(resultado))
} catch (e) {
  const erro = e.code ? 'Falha ao abrir os arquivos. Verifique a pasta e as permissões.' : e.message
  console.error(saida({ erro, detalhes: e.campos }))
  process.exitCode = 1
}
