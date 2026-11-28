// Utilidades de texto da tela: escapar HTML, um markdown leve (o que o Jarvis escreve e as notas) e o "há quanto tempo".
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const semAcento = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function emLinha(t) {
  return t
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, alvo, rotulo) => `<span class="wl" data-nota="${alvo.trim()}">${rotulo || alvo}</span>`)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
}

/** Markdown leve, já escapado: títulos, listas, citações, blocos de código, negrito, itálico, código, [[links]] e links. */
export function md(texto) {
  const linhas = esc(texto || '').split('\n')
  let saida = '', lista = null, codigo = false
  const fecharLista = () => { if (lista) { saida += `</${lista}>`; lista = null } }
  for (const linha of linhas) {
    if (linha.trim().startsWith('```')) { fecharLista(); saida += codigo ? '</pre>' : '<pre>'; codigo = !codigo; continue }
    if (codigo) { saida += linha + '\n'; continue }
    const item = linha.match(/^\s*(\d+\.|[-*])\s+(.*)/)
    if (item) {
      const tag = /\d/.test(item[1]) ? 'ol' : 'ul'
      if (lista !== tag) { fecharLista(); saida += `<${tag}>`; lista = tag }
      saida += `<li>${emLinha(item[2].replace(/^\[( |x)\]\s*/, (_, x) => (x === 'x' ? '☑ ' : '☐ ')))}</li>`
      continue
    }
    fecharLista()
    const titulo = linha.match(/^(#{1,4})\s+(.*)/)
    if (titulo) saida += `<h${Math.min(4, titulo[1].length + 2)}>${emLinha(titulo[2])}</h${Math.min(4, titulo[1].length + 2)}>`
    else if (linha.startsWith('&gt; ')) saida += `<blockquote>${emLinha(linha.slice(5))}</blockquote>`
    else if (/^\|.*\|$/.test(linha.trim())) saida += /^\|[\s:|-]+\|$/.test(linha.trim()) ? '' : `<p class="tab">${emLinha(linha.trim().slice(1, -1).split('|').map((c) => c.trim()).join(' · '))}</p>`
    else if (linha.trim()) saida += `<p>${emLinha(linha)}</p>`
  }
  fecharLista()
  return saida + (codigo ? '</pre>' : '')
}

/** "agora", "há 5 min", "há 3h", "há 2 dias". */
export function atualizadoHa(mtime) {
  const min = Math.floor((Date.now() - mtime) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  if (min < 60 * 24) return `há ${Math.floor(min / 60)}h`
  return `há ${Math.floor(min / 1440)} dias`
}

const NOMES_DE_FERRAMENTA = [
  [/TickTick/, 'olhando o TickTick'], [/Gmail/, 'lendo seus e-mails'], [/Google_Calendar/, 'olhando a agenda'], [/Google_Drive/, 'olhando o Drive'],
  [/^Read$/, 'lendo as notas'], [/^(Write|Edit|MultiEdit)$/, 'escrevendo no cofre'], [/^(Glob|Grep)$/, 'procurando no cofre'],
  [/^Web/, 'pesquisando na web'], [/^Skill$/, 'usando uma skill'], [/^ToolSearch$/, 'preparando as ferramentas'],
]
export const descreverFerramenta = (nome) => (NOMES_DE_FERRAMENTA.find(([re]) => re.test(nome)) || [null, 'trabalhando'])[1]
