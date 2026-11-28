// Importa as conversas do Claude (exportação de claude.ai → Configurações → Privacidade → Exportar dados) para o cofre:
// cada conversa vira uma nota em "30 Conversas/Claude.ai/". Nunca sobrescreve e não importa duas vezes a mesma conversa.
// Uso: node importar-conversas.mjs <export.zip | conversations.json> <pasta do cofre> [--categoria Conversas]
import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const LIMITE_NOTA = 200_000          // caracteres por nota (conversas gigantes são cortadas, com aviso no fim)
const existe = (p) => access(p).then(() => true, () => false)

async function lerExportacao(arquivo) {
  if (arquivo.endsWith('.json')) return JSON.parse(await readFile(arquivo, 'utf8'))
  const nomes = execFileSync('unzip', ['-Z1', arquivo], { encoding: 'utf8' }).split('\n')
  const alvo = nomes.find((n) => /(^|\/)conversations\.json$/.test(n))
  if (!alvo) throw new Error('o .zip não tem conversations.json (é mesmo a exportação do claude.ai?)')
  return JSON.parse(execFileSync('unzip', ['-p', arquivo, alvo], { encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024 }))
}

/** O texto de uma mensagem, em qualquer um dos formatos da exportação (text direto ou blocos de content). */
function textoDa(m) {
  const blocos = (m.content || []).filter((b) => b.type === 'text' && b.text).map((b) => b.text)
  return (blocos.length ? blocos.join('\n\n') : m.text || '').trim()
}
const nomeSeguro = (t) => (t || 'Sem título').replace(/[\\/:*?"<>|#^[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Sem título'

function montarNota(c, categoria) {
  const data = (c.created_at || '').slice(0, 10) || 'sem-data', titulo = nomeSeguro(c.name)
  const mensagens = (c.chat_messages || []).map((m) => ({ quem: m.sender === 'human' ? 'Você' : 'Claude', texto: textoDa(m) })).filter((m) => m.texto)
  let corpo = mensagens.map((m) => `**${m.quem}:** ${m.texto}`).join('\n\n')
  if (corpo.length > LIMITE_NOTA) corpo = `${corpo.slice(0, LIMITE_NOTA)}\n\n> (conversa cortada aqui: era longa demais para uma nota)`
  const frontmatter = `---\ncategoria: ${categoria}\ntipo: conversa\norigem: claude.ai\ncriado: ${data}\nconversa: ${c.uuid}\nmensagens: ${mensagens.length}\nrevisada: false\ntags: [claude-ai]\n---\n\n`
  return { data, titulo, mensagens: mensagens.length, texto: `${frontmatter}# ${titulo}\n\n${corpo}\n\nLigada a [[Mapa · ${categoria}]]\n` }
}

async function principal() {
  const [arquivo, cofre, ...resto] = process.argv.slice(2)
  if (!arquivo || !cofre) throw new Error('uso: node importar-conversas.mjs <export.zip | conversations.json> <pasta do cofre> [--categoria Conversas]')
  const categoria = resto[0] === '--categoria' && resto[1] ? resto[1] : 'Conversas'
  const destino = path.join(cofre, '30 Conversas', 'Claude.ai'), registro = path.join(cofre, '.importacoes', 'claude-ai.json')
  await mkdir(destino, { recursive: true }); await mkdir(path.dirname(registro), { recursive: true })
  const jaImportadas = new Set(await readFile(registro, 'utf8').then(JSON.parse, () => []))
  const conversas = await lerExportacao(arquivo)
  if (!Array.isArray(conversas)) throw new Error('formato inesperado: conversations.json deveria ser uma lista')
  const resumo = { novas: 0, repetidas: 0, vazias: 0 }
  for (const c of conversas) {
    if (!c.uuid || jaImportadas.has(c.uuid)) { resumo.repetidas++; continue }
    const nota = montarNota(c, categoria)
    if (!nota.mensagens) { resumo.vazias++; jaImportadas.add(c.uuid); continue }
    let nome = `${nota.data} - ${nota.titulo}.md`
    for (let n = 2; await existe(path.join(destino, nome)); n++) nome = `${nota.data} - ${nota.titulo} (${n}).md`
    await writeFile(path.join(destino, nome), nota.texto, { encoding: 'utf8', flag: 'wx' })
    jaImportadas.add(c.uuid); resumo.novas++
  }
  await writeFile(registro, JSON.stringify([...jaImportadas]))
  process.stdout.write(`${JSON.stringify({ ok: true, pasta: destino, ...resumo }, null, 2)}\n`)
}

principal().catch((erro) => { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) })
