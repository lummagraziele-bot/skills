// Limpa caches que se refazem sozinhos, usando os comandos oficiais de cada ferramenta (nunca apaga pastas na mão).
// Uso: node limpar-caches.mjs --tipo homebrew | npm
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { responder, falhar } from './base.mjs'

const livreMB = () => { const s = fs.statfsSync('/System/Volumes/Data'); return Math.round((s.bavail * s.bsize) / 1048576) }
const primeiro = (nome) => [`/opt/homebrew/bin/${nome}`, `/usr/local/bin/${nome}`].find((p) => fs.existsSync(p))
const COMANDOS = {
  homebrew: [primeiro('brew'), ['cleanup', '--prune=all', '-q']],
  npm: [primeiro('npm'), ['cache', 'clean', '--force']],
}
try {
  const i = process.argv.indexOf('--tipo'), tipo = process.argv[i + 1]
  if (i < 0 || !COMANDOS[tipo]) throw new Error('uso: node limpar-caches.mjs --tipo homebrew | npm')
  if (!COMANDOS[tipo][0]) throw new Error(`${tipo} não está instalado neste Mac`)
  const antes = livreMB()
  execFileSync(COMANDOS[tipo][0], COMANDOS[tipo][1], { stdio: 'ignore', timeout: 600000 })
  responder({ ok: true, tipo, liberadoMB: Math.max(0, livreMB() - antes) })
} catch (erro) { falhar(erro) }
