// Analisa o espaço do Mac SEM mexer em nada: espaço livre, pastas pessoais, arquivos grandes, Downloads antigos, duplicados
// e caches que se refazem sozinhos. Responde em JSON, com as sugestões já classificadas.
// Uso: node analisar-espaco.mjs [--resumo]   (--resumo: só o espaço livre e o alerta, rápido, para o painel)
import { statfsSync, readdirSync, statSync, createReadStream, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const CASA = os.homedir(), GB = 1024 ** 3, MB = 1024 ** 2
const LIMITE_ALERTA_GB = Number(process.env.CUIDAR_ESPACO_MINIMO_GB || 20)
export const PASTAS_PESSOAIS = ['Downloads', 'Desktop', 'Documents', 'Movies', 'Pictures', 'Music'].map((p) => path.join(CASA, p))
const gb = (b) => +(b / GB).toFixed(1), mb = (b) => Math.round(b / MB)

export function espacoLivre() {
  const s = statfsSync('/System/Volumes/Data'), total = s.blocks * s.bsize, livre = s.bavail * s.bsize
  return { totalGB: gb(total), livreGB: gb(livre), alerta: gb(livre) < LIMITE_ALERTA_GB, limiteGB: LIMITE_ALERTA_GB }
}

function tamanhoDe(caminho) {
  try { return Number(execFileSync('du', ['-sk', caminho], { encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'ignore'] }).split('\t')[0]) * 1024 } catch { return 0 }
}

/** Todos os arquivos (não ocultos) de uma pasta, com tamanho e data de modificação; não entra em pacotes .app/.photoslibrary. */
function* arquivos(pasta, profundidade = 6) {
  let entradas = []
  try { entradas = readdirSync(pasta, { withFileTypes: true }) } catch { return }
  for (const e of entradas) {
    if (e.name.startsWith('.')) continue
    const p = path.join(pasta, e.name)
    if (e.isDirectory() && !/\.(app|photoslibrary|musiclibrary|bundle)$/i.test(e.name) && profundidade > 0) yield* arquivos(p, profundidade - 1)
    else if (e.isFile()) { try { const s = statSync(p); yield { caminho: p, bytes: s.size, alterado: s.mtimeMs } } catch { /* sem acesso */ } }
  }
}

const md5 = (arquivo) => new Promise((ok) => { const h = createHash('md5'); createReadStream(arquivo).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', () => ok(null)) })

/** Duplicados: mesmo tamanho (> 1 MB) e mesmo conteúdo. Fica a cópia mais antiga; as outras são candidatas. */
async function duplicados(lista) {
  const porTamanho = new Map()
  for (const a of lista.filter((x) => x.bytes > MB)) porTamanho.set(a.bytes, [...(porTamanho.get(a.bytes) || []), a])
  const saida = []
  for (const grupo of [...porTamanho.values()].filter((g) => g.length > 1)) {
    const porHash = new Map()
    for (const a of grupo) { const h = await md5(a.caminho); if (h) porHash.set(h, [...(porHash.get(h) || []), a]) }
    for (const iguais of [...porHash.values()].filter((g) => g.length > 1)) {
      const [manter, ...extras] = iguais.sort((x, y) => x.alterado - y.alterado)
      saida.push({ manter: manter.caminho, extras: extras.map((x) => x.caminho), mbCada: mb(manter.bytes) })
    }
  }
  return saida
}

/** Caches que se refazem sozinhos, com a forma segura de limpar (só estes dois têm script de limpeza). */
function caches() {
  const binario = ['/opt/homebrew/bin/brew', '/usr/local/bin/brew'].find(existsSync)
  const brew = binario ? execFileSync(binario, ['--cache'], { encoding: 'utf8' }).trim() : null
  return [
    brew && { nome: 'homebrew', o_que: 'Instaladores antigos do Homebrew', mb: mb(tamanhoDe(brew)), limpar: 'limpar-caches.mjs --tipo homebrew' },
    existsSync(path.join(CASA, '.npm', '_cacache')) && { nome: 'npm', o_que: 'Cache de pacotes do Node (npm)', mb: mb(tamanhoDe(path.join(CASA, '.npm', '_cacache'))), limpar: 'limpar-caches.mjs --tipo npm' },
  ].filter(Boolean)
}

async function analiseCompleta() {
  const pastas = PASTAS_PESSOAIS.filter(existsSync).map((p) => ({ pasta: p.replace(CASA, '~'), mb: mb(tamanhoDe(p)) }))
  const todos = PASTAS_PESSOAIS.flatMap((p) => [...arquivos(p)])
  const limite30 = Date.now() - 30 * 86400000
  const grandes = todos.filter((a) => a.bytes > 200 * MB).sort((x, y) => y.bytes - x.bytes).slice(0, 25).map((a) => ({ caminho: a.caminho.replace(CASA, '~'), mb: mb(a.bytes), alterado: new Date(a.alterado).toISOString().slice(0, 10) }))
  const downloadsAntigos = todos.filter((a) => a.caminho.startsWith(path.join(CASA, 'Downloads')) && a.alterado < limite30)
  const lixeira = mb(tamanhoDe(path.join(CASA, '.Trash')))
  return {
    ...espacoLivre(), pastas, grandes,
    downloadsAntigos: { quantidade: downloadsAntigos.length, mb: mb(downloadsAntigos.reduce((s, a) => s + a.bytes, 0)), maiores: downloadsAntigos.sort((x, y) => y.bytes - x.bytes).slice(0, 15).map((a) => ({ caminho: a.caminho.replace(CASA, '~'), mb: mb(a.bytes) })) },
    duplicados: (await duplicados(todos)).slice(0, 30), caches: caches(), lixeiraMB: lixeira,
    naoMexer: 'Sistema, aplicativos, ~/Library, pastas de projetos e o próprio Google Drive.',
  }
}

// roda só como script (um painel pode importar espacoLivre)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const resultado = process.argv.includes('--resumo') ? espacoLivre() : await analiseCompleta()
  process.stdout.write(`${JSON.stringify(resultado, null, 2)}\n`)
}
