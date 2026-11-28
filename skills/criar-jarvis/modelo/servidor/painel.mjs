// O painel fixo da tela: agenda do mês e tarefas do dia, buscadas pelo próprio Claude (a única ponte com o TickTick e o Google
// Calendar) num formato JSON fixo, e guardadas em cache. Também guarda o resumo do dia e conclui tarefas (com o clique da pessoa).
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { consultarJson } from './cerebro.mjs'
import { hoje, fuso } from './tempo.mjs'

const VALIDADE_MS = 30 * 60 * 1000
const NAO_ALTERE = 'Tarefa de sistema: NÃO converse e NÃO altere nada. Responda APENAS com um JSON válido, sem texto antes ou depois.'

function somarDias(dataIso, dias) {
  const d = new Date(`${dataIso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}
/** O mês (AAAA-MM) com uma semana de folga de cada lado (para a vista de semana que cruza o mês). */
function faixaDoMes(mes) {
  const [ano, m] = mes.split('-').map(Number)
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  return { inicio: somarDias(`${mes}-01`, -7), fim: somarDias(`${mes}-${String(ultimo).padStart(2, '0')}`, 7) }
}

const pedidoAgenda = ({ inicio, fim }) => `${NAO_ALTERE}
Liste os compromissos de ${inicio} até ${fim} (fuso ${fuso()}). Se houver TickTick: list_calendar_accounts → list_calendars → query_calendar_events nesse período em TODOS os calendários. Senão (ou se falhar), use o Google Calendar (list_calendars + list_events de cada calendário).
Formato: {"eventos":[{"titulo":"…","inicio":"AAAA-MM-DDTHH:MM","fim":"AAAA-MM-DDTHH:MM","diaInteiro":false,"calendario":"nome do calendário"}]}
Horários no fuso ${fuso()}. Evento de dia inteiro: "inicio":"AAAA-MM-DD", "diaInteiro":true. Sem compromissos: {"eventos":[]}.`

const pedidoTarefas = (dia, listaAvisos) => `${NAO_ALTERE}
Hoje é ${dia} (fuso ${fuso()}). No TickTick: list_undone_tasks_by_date (hoje), list_undone_tasks_by_time_query (atrasadas, antes de hoje, últimos 14 dias) e list_completed_tasks_by_date (concluídas hoje). IGNORE a lista de avisos do assistente (projectId ${listaAvisos || 'nenhuma'}).
Formato: {"hoje":[T],"atrasadas":[T],"feitasHoje":[T]} com T = {"id":"…","projectId":"…","titulo":"…","lista":"nome da lista","hora":"HH:MM ou null","prioridade":0}`

export function criarPainel({ cofre, raiz, modelo, listaAvisos, temTickTick, nomePessoa }) {
  const arquivo = path.join(raiz, '.tmp', 'painel.json')
  let cache = { agenda: {}, tarefas: null, resumo: null }
  const emAndamento = new Map()
  const carregar = readFile(arquivo, 'utf8').then((t) => { cache = { ...cache, ...JSON.parse(t) } }).catch(() => {})
  const guardar = async () => { await mkdir(path.dirname(arquivo), { recursive: true }); await writeFile(arquivo, JSON.stringify(cache, null, 1)) }
  const fresco = (item) => item && Date.now() - item.quando < VALIDADE_MS

  /** Uma busca por chave de cada vez: pedidos repetidos esperam a mesma resposta. */
  function umaVez(chave, buscar) {
    if (!emAndamento.has(chave)) emAndamento.set(chave, buscar().finally(() => emAndamento.delete(chave)))
    return emAndamento.get(chave)
  }

  async function agenda(mes, forcar) {
    await carregar
    if (!forcar && fresco(cache.agenda[mes])) return cache.agenda[mes]
    return umaVez(`agenda-${mes}`, async () => {
      const { eventos = [] } = await consultarJson({ cofre, pedido: pedidoAgenda(faixaDoMes(mes)), modelo })
      cache.agenda[mes] = { quando: Date.now(), eventos }
      await guardar()
      return cache.agenda[mes]
    })
  }

  async function tarefas(forcar) {
    await carregar
    const dia = hoje()
    if (!forcar && fresco(cache.tarefas) && cache.tarefas.dia === dia) return cache.tarefas
    return umaVez('tarefas', async () => {
      const lista = temTickTick ? await consultarJson({ cofre, pedido: pedidoTarefas(dia, listaAvisos), modelo }) : {}
      cache.tarefas = { quando: Date.now(), dia, hoje: lista.hoje || [], atrasadas: lista.atrasadas || [], feitasHoje: lista.feitasHoje || [] }
      await guardar()
      return cache.tarefas
    })
  }

  /** Concluir uma tarefa: só acontece pelo clique da pessoa na caixinha (é a confirmação dela). */
  async function concluir({ id, projectId }) {
    if (!/^\w+$/.test(id || '') || !/^\w+$/.test(projectId || '')) throw new Error('tarefa inválida')
    const pedido = `Tarefa de sistema: ${nomePessoa} marcou como feita a tarefa id ${id} (projectId ${projectId}). Conclua SÓ essa tarefa com mcp__claude_ai_TickTick__complete_task e mais nada. Responda apenas o JSON {"ok":true} ou {"ok":false,"motivo":"…"}.`
    const resposta = await consultarJson({ cofre, pedido, modelo })
    if (!resposta.ok) throw new Error(resposta.motivo || 'não consegui concluir')
    cache.tarefas = null
    await guardar()
    return resposta
  }

  async function guardarResumo(texto) { await carregar; cache.resumo = { dia: hoje(), quando: Date.now(), texto }; await guardar() }
  async function resumo() { await carregar; return cache.resumo?.dia === hoje() ? cache.resumo : null }
  function invalidarAgenda() { cache.agenda = {}; cache.tarefas = null }

  return { agenda, tarefas, concluir, resumo, guardarResumo, invalidarAgenda }
}
