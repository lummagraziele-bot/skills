// O cofre do Obsidian: lê as notas (as estrelas) e as skills (o arco). Escrever skills nunca apaga: o que sai vai para o arquivo.
import { readdir, readFile, stat, writeFile, mkdir, rename } from 'node:fs/promises'
import path from 'node:path'

// As categorias de cada assistente vêm do config.json (a ficha da pessoa). A ordem define a faixa da estrela na constelação.
export let CATEGORIAS = ['Memória']
let categoriaPorPasta = {}
export function definirCategorias(lista, pastaDeMemoria) {
  CATEGORIAS = lista
  const se = (nome) => (lista.includes(nome) ? nome : lista[0])
  categoriaPorPasta = { '30 Conversas': se('Conversas'), '40 Diário': se('Agenda & Tarefas'), [pastaDeMemoria]: se('Memória') }
}
const FORA_DO_DISCO = new Set(['CLAUDE.md'])
const NOME_DE_SKILL = /^[a-z0-9][a-z0-9-]{0,62}$/

function lerValor(bruto) {
  const valor = bruto.replace(/\s+#.*$/, '').trim()
  if (valor.startsWith('[') && valor.endsWith(']')) {
    return valor.slice(1, -1).split(',').map((item) => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
  }
  return valor.replace(/^["'](.*)["']$/, '$1')
}

export function lerFrontmatter(texto) {
  const bloco = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!bloco) return { dados: {}, corpo: texto }
  const dados = {}
  for (const linha of bloco[1].split(/\r?\n/)) {
    const par = linha.match(/^([\w-]+):\s*(.*)$/)
    if (par) dados[par[1]] = lerValor(par[2])
  }
  return { dados, corpo: texto.slice(bloco[0].length) }
}

const extrairLinks = (texto) => [...new Set([...texto.matchAll(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)].map((m) => m[1].trim()))]

async function listarMarkdown(pasta, raiz = pasta) {
  const encontrados = []
  for (const entrada of await readdir(pasta, { withFileTypes: true })) {
    if (entrada.name.startsWith('.')) continue
    const caminho = path.join(pasta, entrada.name)
    if (entrada.isDirectory()) encontrados.push(...await listarMarkdown(caminho, raiz))
    else if (entrada.name.endsWith('.md') && !(pasta === raiz && FORA_DO_DISCO.has(entrada.name))) encontrados.push(path.relative(raiz, caminho))
  }
  return encontrados
}

async function lerNota(cofre, relativo) {
  const absoluto = path.join(cofre, relativo)
  const [texto, info] = await Promise.all([readFile(absoluto, 'utf8'), stat(absoluto)])
  const { dados, corpo } = lerFrontmatter(texto)
  const pasta = relativo.includes(path.sep) ? relativo.split(path.sep)[0] : ''
  const categoria = CATEGORIAS.includes(dados.categoria) ? dados.categoria : (categoriaPorPasta[pasta] || CATEGORIAS[0])
  return {
    nome: relativo, titulo: path.basename(relativo, '.md'), categoria, cat: CATEGORIAS.indexOf(categoria),
    kb: Math.max(1, Math.round(info.size / 1024)), mtime: info.mtimeMs, linksBrutos: extrairLinks(corpo),
  }
}

/** Todas as notas, com os [[links]] resolvidos para o caminho da nota (os que apontam para nada ficam de fora). */
export async function listarNotas(cofre) {
  const notas = await Promise.all((await listarMarkdown(cofre)).map((rel) => lerNota(cofre, rel)))
  const porTitulo = new Map(notas.map((nota) => [nota.titulo.toLowerCase(), nota.nome]))
  for (const nota of notas) {
    nota.links = nota.linksBrutos.map((alvo) => porTitulo.get(path.basename(alvo, '.md').toLowerCase())).filter((alvo) => alvo && alvo !== nota.nome)
    delete nota.linksBrutos
  }
  return notas.sort((a, b) => a.nome.localeCompare(b.nome))
}

/** O texto de uma nota, só se o caminho estiver dentro do cofre. */
export async function lerConteudo(cofre, relativo) {
  const absoluto = path.resolve(cofre, relativo)
  if (!absoluto.startsWith(cofre + path.sep) || !absoluto.endsWith('.md')) throw new Error('caminho fora do cofre')
  return lerFrontmatter(await readFile(absoluto, 'utf8'))
}

const pastaDeSkills = (cofre) => path.join(cofre, '.claude', 'skills')

export async function listarSkills(cofre) {
  const entradas = await readdir(pastaDeSkills(cofre), { withFileTypes: true }).catch(() => [])
  const skills = []
  for (const entrada of entradas.filter((e) => e.isDirectory())) {
    const texto = await readFile(path.join(pastaDeSkills(cofre), entrada.name, 'SKILL.md'), 'utf8').catch(() => null)
    if (!texto) continue
    const { dados, corpo } = lerFrontmatter(texto)
    skills.push({ nome: entrada.name, descricao: dados.description || '', categorias: [].concat(dados.categorias || []), corpo: corpo.trim() })
  }
  return skills.sort((a, b) => a.nome.localeCompare(b.nome))
}

/** Guarda a skill tirando-a do arco: a pasta vai para .claude/skills-arquivadas, nunca é apagada. */
export async function arquivarSkill(cofre, nome) {
  if (!NOME_DE_SKILL.test(nome)) throw new Error('nome de skill inválido')
  const destino = path.join(cofre, '.claude', 'skills-arquivadas')
  await mkdir(destino, { recursive: true })
  await rename(path.join(pastaDeSkills(cofre), nome), path.join(destino, `${nome}-${Date.now()}`))
}

export async function salvarSkill(cofre, { nome, descricao, corpo, categorias = [], anterior }) {
  if (!NOME_DE_SKILL.test(nome)) throw new Error('nome de skill inválido')
  const linha = (texto) => String(texto || '').replace(/\s+/g, ' ').trim()
  if (anterior && anterior !== nome) await arquivarSkill(cofre, anterior)
  const pasta = path.join(pastaDeSkills(cofre), nome)
  await mkdir(pasta, { recursive: true })
  const lista = categorias.filter((c) => CATEGORIAS.includes(c))
  const cabecalho = `---\nname: ${nome}\ndescription: ${linha(descricao)}\n${lista.length ? `categorias: [${lista.join(', ')}]\n` : ''}---\n\n`
  await writeFile(path.join(pasta, 'SKILL.md'), cabecalho + String(corpo || '').trim() + '\n', 'utf8')
}
