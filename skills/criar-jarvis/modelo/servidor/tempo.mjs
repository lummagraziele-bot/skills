// O relógio da pessoa (fuso e cidade do config.json): o que o assistente considera "agora", "hoje" e o período do dia.
let FUSO = 'America/Sao_Paulo', CIDADE = ''
export function definirFuso(fuso, cidade) { FUSO = fuso || FUSO; CIDADE = cidade || '' }
export const fuso = () => FUSO
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

function partes(data) {
  const formato = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
  const p = Object.fromEntries(formato.formatToParts(data).map(({ type, value }) => [type, value]))
  const semana = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  return { ano: p.year, mes: p.month, dia: p.day, hora: Number(p.hour), minuto: p.minute, semana }
}

/** "2026-11-27" no fuso da pessoa. */
export const hoje = (data = new Date()) => { const p = partes(data); return `${p.ano}-${p.mes}-${p.dia}` }

/** "[agora: sexta, 27/11/2026 22:40 (Cidade)]": vai no começo de cada mensagem para o assistente saber a hora certa. */
export function carimbo(data = new Date()) {
  const p = partes(data)
  return `[agora: ${DIAS[p.semana]}, ${p.dia}/${p.mes}/${p.ano} ${String(p.hora).padStart(2, '0')}:${p.minuto}${CIDADE ? ` (${CIDADE})` : ''}]`
}

/** manha (até 12h), tarde (12–18h) ou noite (18h em diante); e se é fim de semana. */
export function periodo(data = new Date()) {
  const p = partes(data)
  return { nome: p.hora < 12 ? 'manha' : p.hora < 18 ? 'tarde' : 'noite', fimDeSemana: p.semana === 0 || p.semana === 6 }
}
