// O painel fixo da esquerda: cards recolhíveis com Hoje (agenda + tarefas), Calendário (mês, semana, dia), Resumo do dia,
// Estudos de hoje e Notas de hoje. Os dados vêm do servidor (/api/painel/*).
// Segurança: innerHTML só recebe HTML fixo deste arquivo ou a saída de md() (que escapa tudo); textos de fora entram por textContent.
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const CHAVE_FECHADOS = 'assistente-painel-fechados'
const dois = (n) => String(n).padStart(2, '0')
export const dataIso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
const deIso = (iso) => new Date(`${iso}T12:00:00`)
const somarDias = (iso, n) => { const d = deIso(iso); d.setDate(d.getDate() + n); return dataIso(d) }
const hora = (inicio) => (inicio.length > 10 ? inicio.slice(11, 16) : 'dia todo')
const doDia = (eventos, iso) => eventos.filter((e) => e.inicio.slice(0, 10) === iso).sort((a, b) => a.inicio.localeCompare(b.inicio))

function lerFechados() { try { return new Set(JSON.parse(localStorage.getItem(CHAVE_FECHADOS)) || []) } catch { return new Set() } }
function guardarFechados(fechados) { try { localStorage.setItem(CHAVE_FECHADOS, JSON.stringify([...fechados])) } catch { /* sem armazenamento: só não lembra */ } }

function elemento(tag, classe, texto) {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto != null) e.textContent = texto
  return e
}
/** Um item "hora · título" (compromisso). */
function itemEvento(e) {
  const li = elemento('li')
  li.append(elemento('b', null, hora(e.inicio)), elemento('span', null, e.titulo))
  li.title = e.calendario || ''
  return li
}

/** Um card recolhível: cabeçalho (título + botões) e corpo. O estado aberto/fechado fica lembrado no navegador. */
function criarCard(raiz, id, titulo, fechados) {
  const card = elemento('section', 'card'), cab = elemento('header'), dobrar = elemento('button', 'dobrar')
  card.id = `card-${id}`
  dobrar.type = 'button'; dobrar.title = 'Recolher ou abrir'
  const rotulo = elemento('b', null, titulo), acoes = elemento('span', 'acoes-card'), corpo = elemento('div', 'corpo')
  dobrar.append(elemento('span', 'seta', '▾'), rotulo)
  cab.append(dobrar, acoes); card.append(cab, corpo)
  card.classList.toggle('fechado', fechados.has(id))
  dobrar.addEventListener('click', () => {
    card.classList.toggle('fechado')
    if (card.classList.contains('fechado')) fechados.add(id); else fechados.delete(id)
    guardarFechados(fechados)
  })
  raiz.appendChild(card)
  return { card, corpo, acoes, titulo: rotulo }
}
function botao(pai, rotulo, titulo, aoClicar) {
  const b = elemento('button', 'mini', rotulo)
  b.type = 'button'; b.title = titulo
  b.addEventListener('click', (e) => { e.stopPropagation(); aoClicar(b) })
  pai.appendChild(b)
  return b
}
const vazio = (texto) => elemento('p', 'vazio', texto)

export function montarPainel({ raiz, api, md, notas, abrirNota, cores }) {
  const fechados = lerFechados()
  const cards = {
    hoje: criarCard(raiz, 'hoje', 'Hoje', fechados),
    calendario: criarCard(raiz, 'calendario', 'Calendário', fechados),
    resumo: criarCard(raiz, 'resumo', 'Resumo do dia', fechados),
    estudos: criarCard(raiz, 'estudos', 'Estudos de hoje', fechados),
    notas: criarCard(raiz, 'notas', 'Notas de hoje', fechados),
  }
  const agendas = new Map()                       // mês (AAAA-MM) → eventos
  let tarefas = null, modo = 'mes', foco = dataIso(new Date())
  const hojeIso = () => dataIso(new Date())
  const eventosDe = (iso) => agendas.get(iso.slice(0, 7)) || []

  async function buscarAgenda(mes, forcar = false) {
    const dados = await api(`/api/painel/agenda?mes=${mes}${forcar ? '&forcar=1' : ''}`)
    agendas.set(mes, dados.eventos || [])
  }

  // ---------- Hoje: compromissos e tarefas (a caixinha conclui no TickTick: o clique é a confirmação da pessoa) ----------
  function linhaTarefa(lista, t, estadoTarefa) {
    const li = elemento('li', `tarefa ${estadoTarefa}`), caixa = elemento('button', 'caixa')
    caixa.type = 'button'; caixa.title = estadoTarefa === 'feita' ? 'Feita' : 'Marcar como feita'
    li.append(caixa, elemento('span', 't', t.titulo), elemento('i', null, [estadoTarefa === 'atrasada' ? 'atrasada' : '', t.hora || '', t.lista || ''].filter(Boolean).join(' · ')))
    if (estadoTarefa !== 'feita') caixa.addEventListener('click', () => concluir(li, t))
    lista.appendChild(li)
  }
  async function concluir(li, t) {
    li.classList.add('concluindo')
    try { await api('/api/painel/concluir', { id: t.id, projectId: t.projectId }); li.className = 'tarefa feita'; atualizarTarefas(true) }
    catch (erro) { li.classList.remove('concluindo'); li.title = `Não consegui concluir: ${erro.message}` }
  }
  function desenharHoje() {
    const { corpo, titulo } = cards.hoje, iso = hojeIso(), d = deIso(iso)
    titulo.textContent = `Hoje · ${DIAS_CURTOS[d.getDay()]} ${dois(d.getDate())}/${dois(d.getMonth() + 1)}`
    corpo.replaceChildren()
    if (!agendas.has(iso.slice(0, 7))) corpo.appendChild(vazio('Carregando a agenda…'))
    else {
      const eventos = doDia(eventosDe(iso), iso), ul = elemento('ul', 'eventos')
      const agora = `${iso}T${dois(new Date().getHours())}:${dois(new Date().getMinutes())}`
      eventos.forEach((e) => { const li = ul.appendChild(itemEvento(e)); if ((e.fim || e.inicio) < agora && !e.diaInteiro) li.classList.add('passou') })
      corpo.appendChild(eventos.length ? ul : vazio('Nenhum compromisso hoje.'))
    }
    if (!tarefas) return corpo.appendChild(vazio('Carregando as tarefas…'))
    const lista = elemento('ul', 'tarefas')
    tarefas.atrasadas.forEach((t) => linhaTarefa(lista, t, 'atrasada'))
    tarefas.hoje.forEach((t) => linhaTarefa(lista, t, 'aberta'))
    tarefas.feitasHoje.forEach((t) => linhaTarefa(lista, t, 'feita'))
    corpo.appendChild(lista.children.length ? lista : vazio('Nenhuma tarefa para hoje no TickTick.'))
  }

  // ---------- Calendário: mês, semana e dia ----------
  function cabecalhoCalendario() {
    const { acoes } = cards.calendario
    acoes.replaceChildren()
    for (const [m, rotulo] of [['mes', 'mês'], ['semana', 'sem'], ['dia', 'dia']]) botao(acoes, rotulo, `Ver por ${rotulo}`, () => { modo = m; desenharCalendario() }).classList.toggle('ativo', modo === m)
  }
  function navegar(passo) {
    if (modo === 'mes') { const d = deIso(foco); d.setDate(1); d.setMonth(d.getMonth() + passo); foco = dataIso(d) }
    else foco = somarDias(foco, modo === 'semana' ? 7 * passo : passo)
    desenharCalendario()
  }
  function desenharMes(corpo) {
    const d = deIso(foco), ano = d.getFullYear(), mes = d.getMonth(), primeiro = new Date(ano, mes, 1).getDay(), total = new Date(ano, mes + 1, 0).getDate()
    const grade = elemento('div', 'grade-mes')
    for (const l of 'DSTQQSS') grade.appendChild(elemento('span', 'sem', l))
    for (let i = 0; i < primeiro; i++) grade.appendChild(elemento('span'))
    for (let dia = 1; dia <= total; dia++) {
      const iso = `${ano}-${dois(mes + 1)}-${dois(dia)}`, n = doDia(eventosDe(iso), iso).length
      const b = elemento('button', `dia${iso === hojeIso() ? ' hoje' : ''}${n ? ' tem' : ''}`, String(dia))
      b.type = 'button'; b.title = n ? `${n} compromisso(s)` : ''
      b.addEventListener('click', () => { foco = iso; modo = 'dia'; desenharCalendario() })
      grade.appendChild(b)
    }
    corpo.appendChild(grade)
  }
  function listaDeDia(pai, iso, limite) {
    const eventos = doDia(eventosDe(iso), iso), ul = elemento('ul', 'eventos')
    eventos.slice(0, limite).forEach((e) => ul.appendChild(itemEvento(e)))
    if (eventos.length > limite) ul.appendChild(elemento('li', 'mais', `+${eventos.length - limite}`))
    if (!eventos.length) ul.appendChild(elemento('li', 'vazio', 'livre'))
    pai.appendChild(ul)
  }
  function desenharSemana(corpo) {
    const inicio = somarDias(foco, -deIso(foco).getDay())
    for (let i = 0; i < 7; i++) {
      const iso = somarDias(inicio, i), d = deIso(iso), bloco = elemento('div', `dia-semana${iso === hojeIso() ? ' hoje' : ''}`)
      bloco.appendChild(elemento('h5', null, `${DIAS_CURTOS[d.getDay()]} ${dois(d.getDate())}/${dois(d.getMonth() + 1)}`))
      listaDeDia(bloco, iso, 3); corpo.appendChild(bloco)
    }
  }
  function tituloDoFoco() {
    const d = deIso(foco)
    if (modo === 'mes') { const t = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) }
    if (modo === 'dia') return `${DIAS_CURTOS[d.getDay()]} ${dois(d.getDate())}/${dois(d.getMonth() + 1)}`
    const ini = deIso(somarDias(foco, -d.getDay())), fim = deIso(somarDias(foco, 6 - d.getDay()))
    return `${dois(ini.getDate())}/${dois(ini.getMonth() + 1)} – ${dois(fim.getDate())}/${dois(fim.getMonth() + 1)}`
  }
  async function desenharCalendario() {
    cabecalhoCalendario()
    const { corpo } = cards.calendario, inicioSemana = somarDias(foco, -deIso(foco).getDay())
    const precisa = new Set(modo === 'semana' ? [inicioSemana.slice(0, 7), somarDias(inicioSemana, 6).slice(0, 7)] : [foco.slice(0, 7)])
    corpo.replaceChildren()
    const nav = elemento('div', 'nav-cal')
    botao(nav, '‹', 'Anterior', () => navegar(-1))
    nav.appendChild(elemento('span', null, tituloDoFoco()))
    botao(nav, '›', 'Próximo', () => navegar(1))
    corpo.appendChild(nav)
    const faltando = [...precisa].filter((m) => !agendas.has(m))
    if (faltando.length) {
      corpo.appendChild(vazio('Carregando…'))
      const falhas = (await Promise.all(faltando.map((m) => buscarAgenda(m).then(() => null, (e) => e)))).filter(Boolean)
      if (falhas.length) return mostrarFalha(corpo, `Não consegui carregar o calendário (${falhas[0].message}).`, desenharCalendario)
      return desenharCalendario()
    }
    if (modo === 'mes') desenharMes(corpo)
    else if (modo === 'semana') desenharSemana(corpo)
    else listaDeDia(corpo, foco, 20)
  }

  // ---------- Resumo do dia, Estudos de hoje, Notas de hoje ----------
  async function atualizarResumo() {
    const { corpo } = cards.resumo, dados = await api('/api/painel/resumo').catch(() => ({ texto: null }))
    corpo.replaceChildren()
    if (dados.texto) { const div = elemento('div', 'md'); div.innerHTML = md(dados.texto); corpo.appendChild(div); return }
    corpo.appendChild(vazio('O resumo de hoje ainda não foi feito.'))
    botao(corpo, 'gerar resumo do dia', 'Pedir o resumo de hoje', async (b) => {
      b.disabled = true; b.textContent = 'montando o resumo…'
      try { await api('/api/painel/resumo', {}); atualizarResumo() } catch (erro) { b.disabled = false; b.textContent = `tentar de novo (${erro.message})` }
    })
  }
  function desenharEstudos() {
    const { corpo } = cards.estudos, iso = hojeIso()
    const blocos = doDia(eventosDe(iso), iso).filter((e) => /estud|aula|curso|leitura|prova|revis/i.test(`${e.calendario} ${e.titulo}`))
    corpo.replaceChildren()
    if (blocos.length) { const ul = elemento('ul', 'eventos'); blocos.forEach((e) => ul.appendChild(itemEvento(e))); corpo.appendChild(ul) }
    else corpo.appendChild(vazio(agendas.size ? 'Nenhum bloco de estudo na agenda de hoje.' : 'Carregando…'))
    corpo.appendChild(elemento('p', 'nota-fase', 'Blocos de estudo da agenda de hoje. Peça um plano de estudos no chat quando quiser.'))
  }
  function desenharNotas() {
    const { corpo } = cards.notas, inicioDoDia = new Date(); inicioDoDia.setHours(0, 0, 0, 0)
    const deHoje = notas().filter((n) => n.mtime >= inicioDoDia.getTime()).sort((a, b) => b.mtime - a.mtime)
    corpo.replaceChildren()
    if (!deHoje.length) return corpo.appendChild(vazio('Nada novo no cofre hoje.'))
    const ul = elemento('ul', 'lista-notas')
    for (const n of deHoje) {
      const li = elemento('li'), bolinha = elemento('span', 'bolinha')
      bolinha.style.background = cores(n.cat)
      li.append(bolinha, elemento('span', null, n.titulo)); li.title = n.nome
      li.addEventListener('click', () => abrirNota(n))
      ul.appendChild(li)
    }
    corpo.appendChild(ul)
  }

  async function atualizarAgenda(forcar = false) {
    const mes = hojeIso().slice(0, 7)
    if (forcar) agendas.clear()
    try { await buscarAgenda(mes, forcar) } catch (erro) { return mostrarFalha(cards.hoje.corpo, `Não consegui carregar a agenda (${erro.message}).`, () => atualizarAgenda(true)) }
    desenharHoje(); desenharEstudos(); desenharCalendario()
  }
  function mostrarFalha(corpo, texto, tentar) {
    corpo.replaceChildren(vazio(texto))
    botao(corpo, 'tentar de novo', 'Buscar outra vez', (b) => { b.disabled = true; b.textContent = 'buscando…'; tentar() })
  }
  async function atualizarTarefas(forcar = false) {
    try { tarefas = await api(`/api/painel/tarefas${forcar ? '?forcar=1' : ''}`) } catch { tarefas = { hoje: [], atrasadas: [], feitasHoje: [] } }
    desenharHoje()
  }
  botao(cards.hoje.acoes, '↻', 'Atualizar agenda e tarefas agora', () => { tarefas = null; agendas.clear(); desenharHoje(); atualizarAgenda(true); atualizarTarefas(true) })

  desenharHoje(); desenharEstudos(); desenharNotas(); desenharCalendario()
  atualizarAgenda(); atualizarTarefas(); atualizarResumo()
  return { atualizarAgenda, atualizarTarefas, atualizarResumo, desenharNotas }
}
