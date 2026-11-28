// A tela do assistente: o céu de constelações (constelacao.js) com as notas reais do cofre, a órbita das skills (os SKILL.md),
// o painel do dia (painel.js) e o chat com o cérebro (o Claude Code, pelo servidor local).
// Segurança: todo texto que vira HTML passa antes por esc() ou md() (texto.js), que escapam tudo.
import { criarCeu, corDaCategoria } from './constelacao.js'
import { esc, md, atualizadoHa, descreverFerramenta } from './texto.js'
import { montarPainel } from './painel.js'

const $ = (s) => document.querySelector(s)
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

async function api(caminho, corpo) {
  const resposta = await fetch(caminho, corpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
  const dados = await resposta.json()
  if (!resposta.ok) throw new Error(dados.erro || `erro ${resposta.status}`)
  return dados
}
/** POST que responde em fluxo (text/event-stream): chama aoEvento a cada evento. Se vier JSON, devolve o JSON. */
async function fluxo(caminho, corpo, aoEvento) {
  const resposta = await fetch(caminho, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo || {}) })
  if (!(resposta.headers.get('content-type') || '').includes('event-stream')) {
    const d = await resposta.json()
    if (!resposta.ok) throw new Error(d.erro)
    return d
  }
  const leitor = resposta.body.getReader(), decodificador = new TextDecoder()
  let resto = ''
  for (;;) {
    const { value, done } = await leitor.read()
    if (done) return null
    const blocos = (resto + decodificador.decode(value, { stream: true })).split('\n\n'); resto = blocos.pop()
    for (const b of blocos) if (b.startsWith('data: ')) aoEvento(JSON.parse(b.slice(6)))
  }
}
/** Escreve HTML já seguro (saída de md()/esc() ou fixo deste arquivo) num elemento. */
function htmlSeguro(el, html) { el.innerHTML = html; return el }

// ---------- identidade (da ficha da pessoa) ----------
let dados = await api('/api/estado')
const AGENTE = dados.agente
document.title = AGENTE
document.documentElement.style.setProperty('--acento', dados.cor)
$('#nome-agente').textContent = AGENTE; $('#nome-chat').textContent = AGENTE
const relogio = () => { $('#relogio').textContent = hhmm(new Date()) }
relogio(); setInterval(relogio, 15000)

// ---------- o céu ----------
const ceu = criarCeu({ canvas: $('#ceu'), notas: dados.notas, categorias: dados.categorias, cor: dados.cor })
const notaPorTitulo = (t) => ceu.notas.find((n) => n.titulo.toLowerCase() === String(t).toLowerCase())
const luzesPendentes = []
const dica = $('#dica')
ceu.aoPassar((n) => {
  dica.hidden = !n
  if (!n) return
  dica.style.left = `${n.tx}px`; dica.style.top = `${n.ty}px`
  dica.querySelector('b').textContent = n.titulo
  dica.querySelector('i').textContent = `${dados.categorias[n.cat]} · atualizada ${atualizadoHa(n.mtime)}`
})
ceu.aoClicar((n) => abrirNota(n))

// ---------- a nota aberta ----------
const janelaNota = $('#nota')
let notaAberta = null
async function abrirNota(n) {
  notaAberta = n; ceu.acender([n.i])
  janelaNota.style.setProperty('--cor', corDaCategoria(n.cat))
  janelaNota.querySelector('.caminho').textContent = n.titulo
  janelaNota.querySelector('.meta-nota').textContent = `${dados.categorias[n.cat]} · ${n.kb} KB · atualizada ${atualizadoHa(n.mtime)}`
  janelaNota.querySelector('.md').textContent = '…'
  const lig = janelaNota.querySelector('.ligadas'); lig.replaceChildren()
  for (const v of ceu.vizinhosDe(n.nome).slice(0, 10)) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = v.titulo
    b.addEventListener('click', () => abrirNota(v)); lig.appendChild(b)
  }
  janelaNota.hidden = false
  const { corpo } = await api(`/api/nota?caminho=${encodeURIComponent(n.nome)}`)
  if (notaAberta === n) htmlSeguro(janelaNota.querySelector('.md'), md(corpo))
}
janelaNota.querySelector('.fechar').addEventListener('click', () => { janelaNota.hidden = true; notaAberta = null })
janelaNota.querySelector('.abrir').addEventListener('click', () => {
  if (notaAberta) location.href = `obsidian://open?vault=${encodeURIComponent(dados.cofre || AGENTE)}&file=${encodeURIComponent(notaAberta.nome.replace(/\.md$/, ''))}`
})

// ---------- a órbita das skills ----------
let skills = dados.skills, skillSel = null, criando = false
const janelaSkill = $('#skill'), form = janelaSkill.querySelector('.editar-form')
function notasDaSkill(s) {
  const cats = (s?.categorias || []).map((c) => dados.categorias.indexOf(c)).filter((i) => i >= 0)
  return ceu.notas.filter((n) => cats.includes(n.cat)).sort((a, b) => b.mtime - a.mtime).slice(0, 8).map((n) => n.i)
}
function montarOrbita() {
  const orbita = $('#orbita'); orbita.replaceChildren()
  for (const s of [...skills, null]) {
    const b = document.createElement('button'); b.type = 'button'
    b.textContent = s ? s.nome : 'nova skill'; b.className = s ? (s === skillSel ? 'ativa' : '') : 'criar'
    b.title = s ? s.descricao : 'Criar uma skill'
    b.addEventListener('click', () => (s ? abrirSkill(s) : criarSkill()))
    orbita.appendChild(b)
  }
}
function abrirSkill(s) {
  skillSel = s; criando = false; ceu.marcar(notasDaSkill(s)); montarOrbita()
  janelaSkill.dataset.modo = 'ler'
  janelaSkill.querySelector('.pasta').textContent = `.claude/skills/${s.nome}/SKILL.md`
  janelaSkill.querySelector('.nome').textContent = s.nome
  janelaSkill.querySelector('.descricao').textContent = s.descricao
  htmlSeguro(janelaSkill.querySelector('.ler .md'), md(s.corpo || ''))
  janelaSkill.hidden = false
}
function editarSkill(s) {
  janelaSkill.dataset.modo = 'editar'
  form.nome.value = s ? s.nome : ''; form.descricao.value = s ? s.descricao : ''; form.corpo.value = s ? s.corpo : ''
  janelaSkill.hidden = false
}
function criarSkill() { criando = true; skillSel = null; ceu.marcar([]); montarOrbita(); editarSkill(null) }
function fecharSkill() { janelaSkill.hidden = true; skillSel = null; criando = false; ceu.marcar([]); montarOrbita() }
janelaSkill.querySelector('.fechar').addEventListener('click', fecharSkill)
janelaSkill.querySelector('.editar').addEventListener('click', () => editarSkill(skillSel))
janelaSkill.querySelector('.arquivar').addEventListener('click', () => { janelaSkill.querySelector('.confirmar b').textContent = skillSel?.nome || ''; janelaSkill.dataset.modo = 'confirmar' })
janelaSkill.querySelector('.nao').addEventListener('click', () => { janelaSkill.dataset.modo = 'ler' })
janelaSkill.querySelector('.sim').addEventListener('click', async () => { await api('/api/skill/arquivar', { nome: skillSel.nome }); fecharSkill(); await recarregar() })
janelaSkill.querySelector('.cancelar').addEventListener('click', () => { if (criando || !skillSel) fecharSkill(); else janelaSkill.dataset.modo = 'ler' })
async function salvarSkillDoForm() {
  const nome = form.nome.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'), descricao = form.descricao.value.trim()
  if (!nome || !descricao) return
  const anterior = criando ? null : skillSel?.nome
  if (skills.some((s) => s.nome === nome && s.nome !== anterior)) { form.nome.setCustomValidity('Já existe uma skill com esse nome'); form.nome.reportValidity(); setTimeout(() => form.nome.setCustomValidity(''), 2000); return }
  const corpo = form.corpo.value || `## Quando usar\n${descricao}\n\n## Passo a passo\n1. …\n\n## Regras\n- …`
  await api('/api/skill', { nome, descricao, corpo, categorias: criando ? [] : skillSel?.categorias || [], anterior })
  await recarregar()
  const salva = skills.find((s) => s.nome === nome)
  if (salva) abrirSkill(salva)
}
form.addEventListener('submit', (e) => { e.preventDefault(); salvarSkillDoForm() })
montarOrbita()

// ---------- o painel do dia ----------
const painel = montarPainel({ raiz: $('#painel'), api, md, notas: () => ceu.notas, cores: corDaCategoria, abrirNota })

/** O cofre mudou (o assistente escreveu, ou a pessoa editou no Obsidian): refaz o céu, a órbita e as notas de hoje. */
async function recarregar() {
  dados = await api('/api/estado')
  ceu.recarregar(dados.notas)
  skills = dados.skills
  if (skillSel) skillSel = skills.find((s) => s.nome === skillSel.nome) || null
  montarOrbita(); painel.desenharNotas()
  for (const caminho of luzesPendentes.splice(0)) ceu.acender([ceu.indice(caminho)])
}
new EventSource('/api/eventos').addEventListener('message', (ev) => {
  const { tipo } = JSON.parse(ev.data)
  if (tipo === 'notas') recarregar()
  if (tipo === 'painel') { painel.atualizarAgenda(); painel.atualizarTarefas() }
  if (tipo === 'resumo') painel.atualizarResumo()
})

// ---------- chat ----------
const caixa = $('#mensagens')
const rolar = () => { caixa.scrollTop = caixa.scrollHeight }
/** Uma bolha. O texto da pessoa é escapado; o do assistente vira markdown (md já escapa). */
function mensagem(quem, texto) {
  const el = document.createElement('div')
  el.className = `msg ${quem}`
  htmlSeguro(el, quem === 'voce' ? esc(texto).replace(/\n/g, '<br>') : md(texto))
  caixa.appendChild(el); rolar()
  return el
}
for (const m of dados.historico || []) mensagem(m.quem === 'voce' ? 'voce' : 'assistente', m.texto).style.animation = 'none'

let pensando = false
function receberResposta() {
  const bolha = htmlSeguro(document.createElement('div'), '<i></i><i></i><i></i><em class="fazendo"></em>')
  bolha.className = 'msg assistente digitando'
  caixa.appendChild(bolha); rolar()
  let texto = '', msg = null, agendado = false
  const pintar = () => { agendado = false; htmlSeguro(msg, md(texto)); rolar() }
  return (ev) => {
    if (ev.tipo === 'texto') {
      if (!msg) { bolha.remove(); msg = mensagem('assistente', '') }
      texto += ev.delta; ceu.falar(true)
      if (!agendado) { agendado = true; requestAnimationFrame(pintar) }
    } else if (ev.tipo === 'ferramenta' && !msg) bolha.querySelector('.fazendo').textContent = descreverFerramenta(ev.nome)
    else if (ev.tipo === 'nota') { const i = ceu.indice(ev.caminho); if (i >= 0) ceu.acender([i]); else luzesPendentes.push(ev.caminho) }
    else if (ev.tipo === 'fim') {
      bolha.remove(); ceu.falar(false)
      if (ev.erro) mensagem('assistente erro', `Tive um problema agora: ${ev.erro}`)
      else if (!msg) mensagem('assistente', '(sem resposta)')
    }
  }
}
async function conversarCom(caminho, corpo) {
  pensando = true; $('#campo').placeholder = `${AGENTE} está pensando…`
  try { await fluxo(caminho, corpo, receberResposta()) } catch (erro) { mensagem('assistente erro', `Não consegui falar com o servidor: ${erro.message}`) }
  finally { pensando = false; ceu.falar(false); $('#campo').placeholder = 'Fale ou digite…'; caixa.querySelectorAll('.digitando').forEach((b) => b.remove()) }
}
$('#entrada').addEventListener('submit', (e) => {
  e.preventDefault()
  const t = $('#campo').value.trim()
  if (!t || pensando) return
  $('#campo').value = ''
  mensagem('voce', t)
  conversarCom('/api/chat', { mensagem: t })
})
$('#novo').addEventListener('click', async () => {
  if (pensando) return
  await api('/api/nova-conversa', {})
  caixa.replaceChildren()
  mensagem('assistente', 'Nova conversa. Se a anterior teve algo importante, guardei o resumo no cofre. ✨')
})
$('#expandir').addEventListener('click', () => {
  const largo = $('#chat').classList.toggle('largo')
  $('#expandir').textContent = largo ? '⤡' : '⤢'; $('#expandir').title = largo ? 'Recolher o chat' : 'Expandir o chat'
})
conversarCom('/api/abertura', {})

// o microfone: ditado do navegador (o texto entra no campo para revisar e enviar)
;(function microfone() {
  const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#mic')
  if (!Reconhecimento) { mic.style.display = 'none'; return }
  const rec = new Reconhecimento(); rec.lang = 'pt-BR'; rec.interimResults = true
  rec.onresult = (ev) => { $('#campo').value = [...ev.results].map((r) => r[0].transcript).join('') }
  rec.onend = () => { mic.classList.remove('ouvindo'); $('#campo').focus() }
  mic.addEventListener('click', () => { if (mic.classList.contains('ouvindo')) rec.stop(); else { mic.classList.add('ouvindo'); rec.start() } })
})()

// os [[links]] (no chat, nas notas e nas skills) abrem a nota; Esc fecha as janelas
document.addEventListener('click', (e) => {
  const wl = e.target.closest?.('.wl[data-nota]')
  if (!wl) return
  const n = notaPorTitulo(wl.dataset.nota)
  if (n) abrirNota(n)
}, true)
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.target.closest?.('input, textarea')) return
  if (!janelaSkill.hidden) fecharSkill(); else if (!janelaNota.hidden) { janelaNota.hidden = true; notaAberta = null }
})
