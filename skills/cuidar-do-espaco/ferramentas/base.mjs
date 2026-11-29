// Travas comuns das ferramentas de espaço: só mexem nas pastas pessoais, nunca sobrescrevem, e registram cada movimento
// em ~/.cuidar-do-espaco/movimentos.jsonl (é o que permite desfazer).
import { existsSync, mkdirSync, renameSync, appendFileSync, readFileSync, readdirSync, statSync, cpSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const CASA = os.homedir()
export const ORIGENS_PERMITIDAS = ['Downloads', 'Desktop', 'Documents', 'Movies', 'Pictures', 'Music'].map((p) => path.join(CASA, p))
export const LIXEIRA = path.join(CASA, '.Trash')
const REGISTRO = path.join(CASA, '.cuidar-do-espaco', 'movimentos.jsonl')

/** A pasta "Meu Drive" (ou "My Drive") do app Google Drive para computador; com mais de uma conta, CUIDAR_ESPACO_DRIVE escolhe. */
function acharDrive() {
  if (process.env.CUIDAR_ESPACO_DRIVE) return process.env.CUIDAR_ESPACO_DRIVE
  const nuvem = path.join(CASA, 'Library', 'CloudStorage')
  const contas = existsSync(nuvem) ? readdirSync(nuvem).filter((n) => n.startsWith('GoogleDrive-')) : []
  for (const conta of contas) for (const nome of ['Meu Drive', 'My Drive']) if (existsSync(path.join(nuvem, conta, nome))) return path.join(nuvem, conta, nome)
  return null
}
export const DRIVE = acharDrive()
export const ARQUIVO_DO_MAC = DRIVE && path.join(DRIVE, 'Arquivo do Mac')
export const exigirDrive = () => { if (!DRIVE) throw new Error('não achei o Google Drive no Mac: instale o app "Google Drive para computador" e entre na conta (ou defina CUIDAR_ESPACO_DRIVE)') }

/** O caminho real (com ~ expandido) e a pasta pessoal de onde ele vem; recusa tudo fora das pastas permitidas. */
export function validarOrigem(entrada) {
  const caminho = path.resolve(entrada.replace(/^~(?=\/|$)/, CASA))
  const raiz = ORIGENS_PERMITIDAS.find((r) => caminho === r || caminho.startsWith(r + path.sep))
  if (!raiz || caminho === raiz) throw new Error(`fora das pastas permitidas (Downloads, Mesa, Documentos, Filmes, Imagens, Música): ${entrada}`)
  if (caminho.split(path.sep).some((parte) => parte.startsWith('.'))) throw new Error(`arquivos ocultos não são movidos: ${entrada}`)
  if (!existsSync(caminho)) throw new Error(`não existe: ${entrada}`)
  return { caminho, raiz }
}

/** Um destino livre: se já existir, acrescenta (2), (3)… antes da extensão. */
export function destinoLivre(destino) {
  const ext = path.extname(destino), base = destino.slice(0, destino.length - ext.length)
  let alvo = destino
  for (let i = 2; existsSync(alvo); i++) alvo = `${base} (${i})${ext}`
  return alvo
}

/** Move (rename; entre volumes diferentes, copia e só depois remove a origem) e registra o movimento. */
export function mover(de, para, tipo) {
  mkdirSync(path.dirname(para), { recursive: true })
  const bytes = statSync(de).isDirectory() ? null : statSync(de).size
  try { renameSync(de, para) } catch (erro) {
    if (erro.code !== 'EXDEV') throw erro
    cpSync(de, para, { recursive: true, errorOnExist: true })
    rmSync(de, { recursive: true })
  }
  mkdirSync(path.dirname(REGISTRO), { recursive: true })
  const registro = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), quando: new Date().toISOString(), tipo, de, para, bytes }
  appendFileSync(REGISTRO, JSON.stringify(registro) + '\n')
  return registro
}

export function lerRegistro() {
  return existsSync(REGISTRO) ? readFileSync(REGISTRO, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []
}
export const registrarDesfeito = (r) => appendFileSync(REGISTRO, JSON.stringify({ ...r, tipo: 'desfeito', desfez: r.id, quando: new Date().toISOString() }) + '\n')
export const responder = (o) => process.stdout.write(`${JSON.stringify(o, null, 2)}\n`)
export const falhar = (e) => { process.stderr.write(`ERRO: ${e.message}\n`); process.exit(1) }
