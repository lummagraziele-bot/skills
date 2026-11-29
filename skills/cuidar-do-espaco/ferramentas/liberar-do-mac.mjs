// Libera o espaço do Mac dos arquivos que já estão em "Meu Drive/Arquivo do Mac": tira a cópia local, o arquivo continua
// no Drive e baixa de novo ao ser aberto. Só age dentro de "Arquivo do Mac". Sem argumento: tudo o que está lá.
// Uso: node liberar-do-mac.mjs ["<caminho dentro de Arquivo do Mac>" …]
import { execFileSync } from 'node:child_process'
import { readdirSync, statSync, existsSync } from 'node:fs'
import path from 'node:path'
import { ARQUIVO_DO_MAC, CASA, exigirDrive, responder, falhar } from './base.mjs'

const SWIFT = path.join(path.dirname(new URL(import.meta.url).pathname), 'liberar.swift')
const ocupadoNoMac = (p) => statSync(p).blocks * 512

function* arquivosLocais(pasta) {
  for (const e of readdirSync(pasta, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    const p = path.join(pasta, e.name)
    if (e.isDirectory()) yield* arquivosLocais(p)
    else if (e.isFile() && ocupadoNoMac(p) > 0) yield p
  }
}

try {
  exigirDrive()
  try { execFileSync('/usr/bin/xcode-select', ['-p'], { stdio: 'ignore' }) } catch { throw new Error('falta o Swift do Mac (Ferramentas de Linha de Comando): rode xcode-select --install, com o ok da pessoa') }
  if (!existsSync(ARQUIVO_DO_MAC)) throw new Error('a pasta "Arquivo do Mac" ainda não existe no Drive')
  const pedidos = process.argv.slice(2).map((e) => path.resolve(e.replace(/^~(?=\/|$)/, CASA)))
  const fora = pedidos.find((p) => !p.startsWith(ARQUIVO_DO_MAC + path.sep))
  if (fora) throw new Error(`só libero arquivos dentro de "Meu Drive/Arquivo do Mac": ${fora}`)
  const alvos = (pedidos.length ? pedidos : [ARQUIVO_DO_MAC]).flatMap((p) => (statSync(p).isDirectory() ? [...arquivosLocais(p)] : [p]))
  if (!alvos.length) { responder({ ok: true, liberadoMB: 0, aviso: 'nada ocupando espaço local' }); process.exit(0) }
  const antes = new Map(alvos.map((p) => [p, ocupadoNoMac(p)]))
  const saida = execFileSync('/usr/bin/swift', [SWIFT, ...alvos], { encoding: 'utf8', timeout: 600000 })
  const pendentes = saida.split('\n').filter((l) => l.startsWith('erro\t')).map((l) => l.split('\t')[1].replace(CASA, '~'))
  const liberado = alvos.reduce((soma, p) => soma + Math.max(0, antes.get(p) - ocupadoNoMac(p)), 0)
  responder({ ok: true, liberadoMB: Math.round(liberado / 1048576), arquivos: alvos.length - pendentes.length, aindaSubindo: pendentes, dica: pendentes.length ? 'Alguns ainda estão subindo para o Drive: tente de novo mais tarde.' : undefined })
} catch (erro) { falhar(erro) }
