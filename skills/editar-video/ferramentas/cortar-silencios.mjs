// Tira as pausas e silêncios do vídeo (o "jump cut" dos Reels), deixando uma pequena folga para não cortar sílabas.
// Uso: node cortar-silencios.mjs <video> [--pausa 0.6] [--limiar -35] [--folga 0.12]
//   --pausa: silêncio mínimo (s) para cortar · --limiar: volume (dB) considerado silêncio · --folga: margem (s) mantida
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { argumentos, medir, saidaPara, manterIntervalos, FFMPEG } from './base.mjs'

function detectarSilencios(video, limiar, pausa) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', video, '-af', `silencedetect=noise=${limiar}dB:d=${pausa}`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const inicios = [...r.stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
  const fins = [...r.stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))
  return inicios.map((ini, i) => [ini, fins[i] ?? Infinity])
}

/** As falas = o que sobra entre os silêncios, com uma folga de cada lado. */
function falas(silencios, duracao, folga) {
  const manter = []
  let inicio = 0
  for (const [a, b] of silencios) {
    if (a - inicio > 0.05) manter.push([Math.max(0, inicio - folga), Math.min(duracao, a + folga)])
    inicio = Math.min(b, duracao)
  }
  if (duracao - inicio > 0.05) manter.push([Math.max(0, inicio - folga), duracao])
  return manter.filter(([x, y]) => y - x > 0.15)
}

try {
  const a = argumentos(), video = a._[0]
  if (!video || !existsSync(video)) throw new Error('uso: node cortar-silencios.mjs <video> [--pausa 0.6] [--limiar -35] [--folga 0.12]')
  const { duracao } = medir(video)
  const silencios = detectarSilencios(video, Number(a.limiar || -35), Number(a.pausa || 0.6))
  if (!silencios.length) { process.stdout.write(`${JSON.stringify({ ok: true, aviso: 'não encontrei pausas para cortar', antes: Math.round(duracao) })}\n`); process.exit(0) }
  const intervalos = falas(silencios, duracao, Number(a.folga || 0.12))
  const saida = manterIntervalos(video, intervalos, saidaPara(video, 'sem-pausas'))
  const depois = intervalos.reduce((s, [x, y]) => s + (y - x), 0)
  process.stdout.write(`${JSON.stringify({ ok: true, saida, pausasCortadas: silencios.length, antes: +duracao.toFixed(1), depois: +depois.toFixed(1) }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
