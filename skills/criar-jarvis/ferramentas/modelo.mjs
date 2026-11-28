// Utilidades do criar-jarvis: preencher os modelos ({{chave}}, {{#chave}}…{{/chave}}, {{^chave}}…{{/chave}}) e validar a ficha.

/** Preenche um modelo. Seções {{#x}} aparecem se x for verdadeiro; {{^x}} se for falso. Chave desconhecida é erro (pega digitação). */
export function preencher(texto, vars) {
  let saida = texto
  const secao = /\{\{([#^])(\w+)\}\}((?:(?!\{\{[#^])[\s\S])*?)\{\{\/\2\}\}/
  for (let m = saida.match(secao); m; m = saida.match(secao)) {
    if (!(m[2] in vars)) throw new Error(`modelo: seção desconhecida "${m[2]}"`)
    const mostrar = m[1] === '#' ? Boolean(vars[m[2]]) : !vars[m[2]]
    saida = saida.replace(m[0], mostrar ? m[3] : '')
  }
  return saida.replace(/\{\{(\w+)\}\}/g, (_, chave) => {
    if (!(chave in vars)) throw new Error(`modelo: chave desconhecida "${chave}"`)
    return String(vars[chave])
  })
}

const SKILLS_DISPONIVEIS = ['resumo-do-dia', 'modo-atarefada', 'check-in-noturno', 'coletar-notas', 'zettelkasten', 'emails-relevantes', 'memoria-da-conversa', 'mentor-de-marca', 'aprender-com-conversas']
const INTEGRACOES = ['ticktick', 'gmail', 'calendar']
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/
export const CATEGORIAS_PADRAO = ['Memória', 'Agenda & Tarefas', 'Estudos', 'Saúde', 'Finanças', 'Trabalho', 'Leituras', 'Conversas']

function exigir(condicao, mensagem) { if (!condicao) throw new Error(`ficha: ${mensagem}`) }
const textoValido = (t, max = 80) => typeof t === 'string' && t.trim().length > 0 && t.length <= max
const listaDeTextos = (l) => Array.isArray(l) && l.every((t) => textoValido(t, 300))

function validarPessoa(p) {
  exigir(p && textoValido(p.tratamento, 40), 'pessoa.tratamento (como o assistente chama a pessoa) é obrigatório')
  exigir(!p.sobre || listaDeTextos(p.sobre), 'pessoa.sobre deve ser uma lista de frases')
  exigir(!p.fuso || /^[A-Za-z_]+\/[A-Za-z_]+$/.test(p.fuso), 'pessoa.fuso deve ser um fuso IANA, ex.: America/Sao_Paulo')
}
function validarAvisos(a) {
  if (a == null) return
  for (const chave of ['manha', 'checkpoint', 'checkin', 'fimDeSemana']) exigir(a[chave] == null || HORA.test(a[chave]), `avisos.${chave} deve ser HH:MM`)
}

/** Confere a ficha da pessoa (o JSON que a entrevista produz). Lança erro com a primeira falha encontrada. */
export function validarFicha(f) {
  exigir(textoValido(f.agente, 30) && /^[\p{L}\p{N} ]+$/u.test(f.agente), 'agente (nome do assistente, só letras, números e espaço) é obrigatório')
  validarPessoa(f.pessoa)
  exigir(!f.cor || /^#[0-9a-fA-F]{6}$/.test(f.cor), 'cor deve ser #RRGGBB')
  exigir(!f.categorias || (Array.isArray(f.categorias) && f.categorias.length >= 2 && f.categorias.length <= 12 && f.categorias.every((c) => textoValido(c, 40))), 'categorias: de 2 a 12 nomes')
  exigir((f.integracoes || []).every((i) => INTEGRACOES.includes(i)), `integracoes válidas: ${INTEGRACOES.join(', ')}`)
  exigir((f.skills || SKILLS_DISPONIVEIS).every((s) => SKILLS_DISPONIVEIS.includes(s)), `skills válidas: ${SKILLS_DISPONIVEIS.join(', ')}`)
  for (const campo of ['personalidade', 'objetivos', 'regras', 'emails']) exigir(!f[campo] || listaDeTextos(f[campo]), `${campo} deve ser uma lista de frases`)
  validarAvisos(f.avisos)
  const usaTickTick = (f.integracoes || []).includes('ticktick')
  exigir(!usaTickTick || (f.ticktick && /^\w+$/.test(f.ticktick.listaAvisos || '') && /^\w+$/.test(f.ticktick.listaEntrada || '')), 'com TickTick, informe ticktick.listaAvisos e ticktick.listaEntrada (ids das listas criadas)')
  return { skills: f.skills || SKILLS_DISPONIVEIS }
}
export { SKILLS_DISPONIVEIS }
