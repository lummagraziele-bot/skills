// O cérebro: o Claude Code em modo headless (claude -p), rodando dentro do cofre, com a conta (e o plano) da pessoa.
// Traduz o stream-json do Claude em eventos simples para a tela: texto, ferramenta, nota lida/escrita, fim.
import { spawn } from 'node:child_process'
import path from 'node:path'

const LIMITE_MS = 6 * 60 * 1000
const FERRAMENTAS_DE_LEITURA = new Set(['Read'])
const FERRAMENTAS_DE_ESCRITA = new Set(['Write', 'Edit', 'MultiEdit'])
// O que o assistente usa sem pedir. As destrutivas (apagar, enviar e-mail, compartilhar) ficam bloqueadas em <cofre>/.claude/settings.json,
// e o bloqueio vence esta lista. As regras de MCP precisam vir pela linha de comando: no settings.json o "allow" delas não vale (achados.md).
const PERMITIDAS = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'Skill', 'ToolSearch',
  'mcp__claude_ai_TickTick', 'mcp__claude_ai_Gmail', 'mcp__claude_ai_Google_Calendar', 'mcp__claude_ai_Google_Drive']

/** O ambiente do processo filho sem chave de API (para cobrar do plano) e sem as marcas de uma sessão-mãe do Claude Code. */
function ambienteLimpo() {
  const ambiente = { ...process.env }
  for (const chave of Object.keys(ambiente)) {
    if (chave === 'ANTHROPIC_API_KEY' || chave === 'CLAUDECODE' || chave.startsWith('CLAUDE_CODE_') || chave === 'CLAUDE_PID' || chave === 'CLAUDE_EFFORT') delete ambiente[chave]
  }
  return ambiente
}

function argumentos({ mensagem, sessao, modelo }) {
  const args = ['-p', mensagem, '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--permission-mode', 'acceptEdits', '--allowedTools', ...PERMITIDAS]
  if (modelo) args.push('--model', modelo)
  if (sessao) args.push('--resume', sessao)
  return args
}

/** Uma nota tocada por uma ferramenta: o caminho relativo ao cofre, se for um .md de dentro dele. */
function notaTocada(cofre, bloco) {
  const arquivo = bloco.input?.file_path
  if (!arquivo || !arquivo.endsWith('.md')) return null
  const relativo = path.relative(cofre, path.resolve(cofre, arquivo))
  if (relativo.startsWith('..') || relativo.startsWith('.claude')) return null
  if (FERRAMENTAS_DE_LEITURA.has(bloco.name)) return { tipo: 'nota', caminho: relativo, acao: 'leu' }
  if (FERRAMENTAS_DE_ESCRITA.has(bloco.name)) return { tipo: 'nota', caminho: relativo, acao: 'escreveu' }
  return null
}

function criarTradutor(cofre, emitir, estado) {
  return (linha) => {
    let ev
    try { ev = JSON.parse(linha) } catch { return }
    if (ev.session_id) estado.sessao = ev.session_id
    if (ev.type === 'stream_event') return traduzirParcial(ev.event, emitir, estado)
    if (ev.type === 'assistant') return traduzirMensagem(cofre, ev.message, emitir, estado)
    if (ev.type === 'result') estado.resultado = ev
  }
}

function traduzirParcial(evento, emitir, estado) {
  if (evento?.type === 'content_block_start' && evento.content_block?.type === 'tool_use') { estado.final = ''; emitir({ tipo: 'ferramenta', nome: evento.content_block.name }) }
  if (evento?.type === 'content_block_start' && evento.content_block?.type === 'text' && estado.texto) emitir({ tipo: 'texto', delta: '\n\n' })
  if (evento?.type !== 'content_block_delta' || evento.delta?.type !== 'text_delta') return
  estado.parcial = true
  estado.texto += evento.delta.text
  estado.final += evento.delta.text
  emitir({ tipo: 'texto', delta: evento.delta.text })
}

function traduzirMensagem(cofre, mensagem, emitir, estado) {
  for (const bloco of mensagem?.content || []) {
    if (bloco.type === 'tool_use') { const nota = notaTocada(cofre, bloco); if (nota) emitir(nota); if (!estado.parcial) estado.final = '' }
    if (bloco.type === 'text' && !estado.parcial && bloco.text) { estado.texto += bloco.text; estado.final += bloco.text; emitir({ tipo: 'texto', delta: bloco.text }) }
  }
}

function executar({ cofre, args, emitir }) {
  return new Promise((resolver) => {
    const estado = { sessao: null, texto: '', final: '', parcial: false, resultado: null }
    const filho = spawn('claude', args, { cwd: cofre, env: ambienteLimpo(), stdio: ['ignore', 'pipe', 'pipe'] })
    const traduzir = criarTradutor(cofre, emitir, estado)
    let resto = '', erros = ''
    filho.stdout.on('data', (pedaco) => {
      const linhas = (resto + pedaco).split('\n'); resto = linhas.pop()
      linhas.forEach(traduzir)
    })
    filho.stderr.on('data', (pedaco) => { erros = (erros + pedaco).slice(-4000) })
    const relogio = setTimeout(() => filho.kill('SIGTERM'), LIMITE_MS)
    filho.on('error', (erro) => { erros += String(erro) })
    filho.on('close', (codigo) => {
      clearTimeout(relogio); if (resto) traduzir(resto)
      resolver({ ...estado, codigo, erros })
    })
  })
}

/** Uma troca com o assistente. Se a sessão antiga não existir mais, recomeça uma nova (uma vez). */
export async function conversar({ cofre, mensagem, sessao, modelo, emitir = () => {} }) {
  let saida = await executar({ cofre, args: argumentos({ mensagem, sessao, modelo }), emitir })
  if (sessao && !saida.texto && saida.codigo !== 0) saida = await executar({ cofre, args: argumentos({ mensagem, modelo }), emitir })
  const erro = saida.codigo !== 0 || saida.resultado?.is_error
  return { sessao: saida.sessao, texto: saida.texto, final: saida.final.trim() || saida.texto, erro: erro ? (saida.resultado?.result || saida.erros.trim().slice(-400) || `saiu com código ${saida.codigo}`) : null }
}

/** Uma consulta avulsa (fora da conversa) que devolve um JSON: o texto entre o primeiro "{" e o último "}". */
export async function consultarJson({ cofre, pedido, modelo, tentativas = 2 }) {
  let ultimoErro = null
  for (let i = 0; i < tentativas; i++) {
    const saida = await executar({ cofre, args: argumentos({ mensagem: pedido, modelo }), emitir: () => {} })
    const inicio = saida.texto.indexOf('{'), fim = saida.texto.lastIndexOf('}')
    try {
      if (saida.codigo !== 0 || inicio < 0 || fim < inicio) throw new Error(saida.resultado?.result || saida.erros.trim().slice(-300) || 'resposta sem JSON')
      return JSON.parse(saida.texto.slice(inicio, fim + 1))
    } catch (erro) { ultimoErro = erro }
  }
  throw ultimoErro
}

/** As ferramentas que mudam a agenda ou as tarefas (para o painel saber que precisa se atualizar). */
export const MEXE_NA_AGENDA = /TickTick__(create_task|update_task|complete_task|complete_tasks_in_project|batch_add_tasks|batch_update_tasks|move_task)|Google_Calendar__(create_event|update_event)/
