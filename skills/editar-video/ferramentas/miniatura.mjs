// Tira um quadro do vídeo em PNG (base para a miniatura do YouTube; a arte final pode ser feita no Canva).
// Uso: node miniatura.mjs <video> [--tempo 0:12]   (sem --tempo: um terço do vídeo)
import { existsSync } from 'node:fs'
import { argumentos, medir, ffmpeg, saidaPara, segundos } from './base.mjs'

try {
  const a = argumentos(), video = a._[0]
  if (!video || !existsSync(video)) throw new Error('uso: node miniatura.mjs <video> [--tempo 0:12]')
  const tempo = a.tempo ? segundos(a.tempo) : medir(video).duracao / 3
  const saida = saidaPara(video, 'miniatura', '.png')
  ffmpeg(['-ss', String(tempo), '-i', video, '-frames:v', '1', saida])
  process.stdout.write(`${JSON.stringify({ ok: true, saida, tempo: +tempo.toFixed(1) }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
