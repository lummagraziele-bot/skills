// O servidor local do assistente: serve a tela, lê o cofre e conversa com o cérebro (claude -p). Só escuta em 127.0.0.1.
// Tudo que é da pessoa vem do config.json na raiz do assistente (gerado pelo criar-jarvis a partir da ficha).
// Uso: node app/servidor/servidor.mjs   (modelo do chat: JARVIS_MODELO, padrão sonnet)
import http from 'node:http'
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { watch, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATEGORIAS, definirCategorias, listarNotas, lerConteudo, listarSkills, salvarSkill, arquivarSkill } from './cofre.mjs'
import { conversar, MEXE_NA_AGENDA } from './cerebro.mjs'
import { criarPainel } from './painel.mjs'
import { carimbo, hoje, periodo, definirFuso } from './tempo.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const CONFIG = JSON.parse(readFileSync(path.join(RAIZ, 'config.json'), 'utf8'))
const COFRE = path.join(RAIZ, CONFIG.cofre)
const FRENTE = path.join(RAIZ, 'app', 'frontend')
const ARQUIVO_ESTADO = path.join(RAIZ, '.tmp', 'estado.json')
const PORTA = Number(CONFIG.porta)
const AGENTE = CONFIG.agente, PESSOA = CONFIG.tratamento
definirCategorias(CONFIG.categorias, CONFIG.pastaMemoria)
definirFuso(CONFIG.fuso, CONFIG.cidade)
const MODELO = process.env.JARVIS_MODELO || 'sonnet'
const MODELO_PAINEL = process.env.JARVIS_MODELO_PAINEL || 'haiku'
const FECHAR_CONVERSA_APOS_MS = 30 * 60 * 1000
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' }

// ---------- estado da conversa (sobrevive a reinícios) ----------
let estado = { sessao: null, trocas: 0, historico: [], aberturas: {} }
let ocupado = false, relogioFechamento = null
const ouvintes = new Set()
const avisarTodos = (evento) => { for (const avisar of ouvintes) avisar(evento) }
const painel = criarPainel({ cofre: COFRE, raiz: RAIZ, modelo: MODELO_PAINEL, listaAvisos: CONFIG.ticktick?.listaAvisos, temTickTick: CONFIG.integracoes.includes('ticktick'), nomePessoa: PESSOA })

async function carregarEstado() {
  try { estado = { ...estado, ...JSON.parse(await readFile(ARQUIVO_ESTADO, 'utf8')) } } catch { /* primeira vez */ }
}
async function guardarEstado() {
  await mkdir(path.dirname(ARQUIVO_ESTADO), { recursive: true })
  await writeFile(ARQUIVO_ESTADO, JSON.stringify(estado, null, 2))
}
function registrar(quem, texto) {
  if (!texto) return
  estado.historico.push({ quem, texto, quando: Date.now() })
  estado.historico = estado.historico.slice(-40)
}

// ---------- respostas ----------
function json(res, corpo, codigo = 200) {
  res.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(corpo))
}
function abrirFluxo(res) {
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive' })
  return (dados) => res.write(`data: ${JSON.stringify(dados)}\n\n`)
}
async function lerCorpo(req) {
  let bruto = ''
  for await (const pedaco of req) { bruto += pedaco; if (bruto.length > 1e6) throw new Error('corpo grande demais') }
  return bruto ? JSON.parse(bruto) : {}
}

async function servirArquivo(req, res) {
  const pedido = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const alvo = path.resolve(FRENTE, '.' + (pedido === '/' ? '/index.html' : pedido))
  if (!alvo.startsWith(FRENTE + path.sep)) return json(res, { erro: 'proibido' }, 403)
  try {
    if (!(await stat(alvo)).isFile()) throw new Error('não é arquivo')
    res.writeHead(200, { 'content-type': TIPOS[path.extname(alvo)] || 'application/octet-stream', 'cache-control': 'no-cache' })
    res.end(await readFile(alvo))
  } catch { json(res, { erro: 'não encontrado' }, 404) }
}

// ---------- o cofre ----------
async function estadoDaTela() {
  const [notas, skills] = await Promise.all([listarNotas(COFRE), listarSkills(COFRE)])
  return { agente: AGENTE, pessoa: PESSOA, cor: CONFIG.cor, cofre: CONFIG.cofre, categorias: CATEGORIAS, notas, skills, historico: estado.historico.slice(-12), modelo: MODELO }
}

function vigiarCofre() {
  let espera = null
  watch(COFRE, { recursive: true }, (_evento, arquivo) => {
    if (!arquivo || /(^|\/)\.(git|obsidian|trash)\//.test(arquivo) || !/\.md$/.test(arquivo)) return
    clearTimeout(espera)
    espera = setTimeout(() => avisarTodos({ tipo: 'notas' }), 700)
  })
}

/** Guarda o cofre no git dele (histórico para desfazer). Nunca falha a conversa. */
function guardarNoGit(mensagem) {
  const git = (args) => new Promise((ok) => spawn('git', ['-C', COFRE, ...args], { stdio: 'ignore' }).on('close', ok).on('error', ok))
  return git(['add', '-A']).then(() => git(['commit', '-q', '-m', mensagem]))
}

// ---------- a conversa ----------
async function trocar({ mensagem, emitir, quemFala = 'voce', mostrarPergunta = true }) {
  ocupado = true
  clearTimeout(relogioFechamento)
  if (mostrarPergunta) registrar(quemFala, mensagem)
  let mexeuNaAgenda = false
  const vigiar = (ev) => { if (ev.tipo === 'ferramenta' && MEXE_NA_AGENDA.test(ev.nome)) mexeuNaAgenda = true; emitir?.(ev) }
  try {
    const saida = await conversar({ cofre: COFRE, mensagem: `${carimbo()}\n${mensagem}`, sessao: estado.sessao, modelo: MODELO, emitir: vigiar })
    if (mexeuNaAgenda) { painel.invalidarAgenda(); avisarTodos({ tipo: 'painel' }) }
    if (saida.sessao) estado.sessao = saida.sessao
    if (saida.erro) process.stderr.write(`[${new Date().toISOString()}] erro do cérebro: ${saida.erro}\n`)
    estado.trocas++
    registrar('jarvis', saida.texto)
    await guardarEstado()
    guardarNoGit(`assistente: conversa ${hoje()}`)
    relogioFechamento = setTimeout(() => fecharConversa('inatividade'), FECHAR_CONVERSA_APOS_MS)
    return saida
  } finally { ocupado = false }
}

/** Fecha a conversa: o assistente guarda o resumo no cofre (skill memoria-da-conversa) e a próxima começa limpa. */
async function fecharConversa(motivo) {
  if (ocupado || !estado.sessao) return
  if (estado.trocas >= 2) {
    await trocar({ mensagem: `[sistema] A conversa terminou (${motivo}). Use a skill memoria-da-conversa para guardar o que importa. Responda só "ok" ou "nada a salvar".`, mostrarPergunta: false })
  }
  Object.assign(estado, { sessao: null, trocas: 0, historico: [] })
  await guardarEstado()
}

async function rotaChat(req, res) {
  const { mensagem } = await lerCorpo(req)
  if (!mensagem || typeof mensagem !== 'string') return json(res, { erro: 'mensagem vazia' }, 400)
  if (ocupado) return json(res, { erro: `${AGENTE} ainda está pensando na mensagem anterior.` }, 409)
  const emitir = abrirFluxo(res)
  const saida = await trocar({ mensagem: mensagem.slice(0, 20000), emitir })
  emitir({ tipo: 'fim', erro: saida.erro })
  res.end()
}

/** Ao abrir a tela: de manhã (ou na primeira vez do dia) o resumo; à noite, em dia útil, o check-in. Uma vez por período. */
function pedidoDeAbertura() {
  const dia = hoje(), { nome, fimDeSemana } = periodo(), feitos = estado.aberturas[dia] || []
  if (nome === 'noite' && !fimDeSemana && !feitos.includes('noite')) return { chave: 'noite', mensagem: `[abertura] ${PESSOA} acabou de abrir a tela à noite. Comece pela skill check-in-noturno, de forma breve e acolhedora.` }
  if (nome !== 'noite' && !feitos.length) return { chave: nome, mensagem: `[abertura] ${PESSOA} acabou de abrir a tela pela primeira vez hoje. Use a skill resumo-do-dia.` }
  return null
}

async function rotaAbertura(_req, res) {
  const pedido = pedidoDeAbertura()
  if (!pedido || ocupado) return json(res, { nada: true })
  estado.aberturas = { [hoje()]: [...(estado.aberturas[hoje()] || []), pedido.chave] }
  const emitir = abrirFluxo(res)
  const saida = await trocar({ mensagem: pedido.mensagem, emitir, mostrarPergunta: false })
  if (saida.erro) estado.aberturas[hoje()] = (estado.aberturas[hoje()] || []).filter((c) => c !== pedido.chave)   // tenta de novo na próxima abertura
  else if (pedido.chave !== 'noite' && saida.final) { await painel.guardarResumo(saida.final); avisarTodos({ tipo: 'resumo' }) }
  await guardarEstado()
  emitir({ tipo: 'fim', erro: saida.erro })
  res.end()
}

function rotaEventos(req, res) {
  const emitir = abrirFluxo(res)
  emitir({ tipo: 'ola' })
  ouvintes.add(emitir)
  const pulso = setInterval(() => res.write(': vivo\n\n'), 25000)
  req.on('close', () => { ouvintes.delete(emitir); clearInterval(pulso) })
}

const parametro = (req, nome) => new URL(req.url, 'http://x').searchParams.get(nome)
const MES_VALIDO = /^\d{4}-\d{2}$/

/** O botão "gerar resumo" do card: uma consulta fora da conversa (não mexe no chat). */
async function gerarResumo(_req, res) {
  const saida = await conversar({ cofre: COFRE, mensagem: `${carimbo()}\n[sistema] Use a skill resumo-do-dia. Responda só com o resumo, sem perguntas no final.`, modelo: MODELO })
  if (saida.erro) return json(res, { erro: saida.erro }, 502)
  await painel.guardarResumo(saida.final)
  json(res, await painel.resumo())
}

const ROTAS = {
  'GET /api/painel/agenda': async (req, res) => {
    const mes = parametro(req, 'mes') || hoje().slice(0, 7)
    if (!MES_VALIDO.test(mes)) return json(res, { erro: 'mês inválido' }, 400)
    json(res, await painel.agenda(mes, parametro(req, 'forcar') === '1'))
  },
  'GET /api/painel/tarefas': async (req, res) => json(res, await painel.tarefas(parametro(req, 'forcar') === '1')),
  'GET /api/painel/resumo': async (_req, res) => json(res, (await painel.resumo()) || { texto: null }),
  'POST /api/painel/resumo': gerarResumo,
  'POST /api/painel/concluir': async (req, res) => { await painel.concluir(await lerCorpo(req)); avisarTodos({ tipo: 'painel' }); json(res, { ok: true }) },
  'GET /api/estado': async (_req, res) => json(res, await estadoDaTela()),
  'GET /api/nota': async (req, res) => json(res, await lerConteudo(COFRE, new URL(req.url, 'http://x').searchParams.get('caminho') || '')),
  'GET /api/eventos': async (req, res) => rotaEventos(req, res),
  'POST /api/chat': rotaChat,
  'POST /api/abertura': rotaAbertura,
  'POST /api/nova-conversa': async (_req, res) => { json(res, { ok: true }); await fecharConversa('nova conversa') },
  'POST /api/skill': async (req, res) => { await salvarSkill(COFRE, await lerCorpo(req)); guardarNoGit('assistente: skill salva'); json(res, { ok: true }) },
  'POST /api/skill/arquivar': async (req, res) => { await arquivarSkill(COFRE, (await lerCorpo(req)).nome); guardarNoGit('assistente: skill arquivada'); json(res, { ok: true }) },
}

const servidor = http.createServer(async (req, res) => {
  const rota = ROTAS[`${req.method} ${new URL(req.url, 'http://x').pathname}`]
  try {
    if (rota) await rota(req, res)
    else if (req.method === 'GET') await servirArquivo(req, res)
    else json(res, { erro: 'rota desconhecida' }, 404)
  } catch (erro) {
    process.stderr.write(`[${new Date().toISOString()}] erro em ${req.method} ${req.url}: ${erro.message || erro}\n`)
    if (!res.headersSent) json(res, { erro: String(erro.message || erro) }, 500)
    else res.end()
  }
})

await carregarEstado()
vigiarCofre()
servidor.listen(PORTA, '127.0.0.1', () => process.stdout.write(`${AGENTE} no ar: http://localhost:${PORTA}\n`))
