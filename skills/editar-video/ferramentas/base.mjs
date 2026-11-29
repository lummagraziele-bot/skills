// Base das ferramentas de vídeo: onde estão os programas, medir um vídeo, rodar o ffmpeg e escolher um nome de saída que
// nunca sobrescreve nada. Tudo roda no Mac; nenhum vídeo sai do computador.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// o ffmpeg completo (com legendas) do Homebrew fica separado do ffmpeg comum
const CANDIDATOS_FFMPEG = ['/opt/homebrew/opt/ffmpeg-full/bin', '/usr/local/opt/ffmpeg-full/bin']
const PASTA_FFMPEG = CANDIDATOS_FFMPEG.find((p) => existsSync(path.join(p, 'ffmpeg')))
export const FFMPEG = PASTA_FFMPEG ? path.join(PASTA_FFMPEG, 'ffmpeg') : 'ffmpeg'
export const FFPROBE = PASTA_FFMPEG ? path.join(PASTA_FFMPEG, 'ffprobe') : 'ffprobe'
export const WHISPER = ['/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli'].find(existsSync) || 'whisper-cli'
// o modelo de voz (1,5 GB) fica fora da skill, num lugar fixo do Mac da pessoa (preparar.sh mostra como baixar)
export const MODELO = process.env.EDITAR_VIDEO_MODELO || path.join(os.homedir(), '.editar-video', 'modelos', 'ggml-large-v3-turbo.bin')

/** Lê os argumentos: posicionais e --opcao valor (ou --opcao sozinha = true). */
export function argumentos(argv = process.argv.slice(2)) {
  const saida = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { saida._.push(argv[i]); continue }
    const chave = argv[i].slice(2), proximo = argv[i + 1]
    saida[chave] = proximo && !proximo.startsWith('--') ? (i++, proximo) : true
  }
  return saida
}

/** Duração (s), largura e altura do vídeo, já considerando vídeo gravado em pé (rotação do celular). */
export function medir(video) {
  const j = JSON.parse(execFileSync(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', video], { encoding: 'utf8' }))
  const v = j.streams.find((s) => s.codec_type === 'video') || {}
  const rotacao = Math.abs(Number(v.tags?.rotate || v.side_data_list?.find((d) => d.rotation != null)?.rotation || 0))
  const deitado = rotacao === 90 || rotacao === 270
  return { duracao: Number(j.format.duration), largura: deitado ? v.height : v.width, altura: deitado ? v.width : v.height, temAudio: j.streams.some((s) => s.codec_type === 'audio') }
}

/** Roda o ffmpeg; em caso de erro, mostra as últimas linhas do que ele disse. */
export function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  // morto por sinal (ex.: limite de tempo): o ffmpeg fecha o arquivo até onde chegou, e ele parece válido mas está curto
  if (r.signal) throw new Error(`a gravação foi interrompida (${r.signal}): o arquivo ficou incompleto e não deve ser usado`)
  if (r.status !== 0) throw new Error(`ffmpeg falhou: ${(r.stderr || '').trim().split('\n').slice(-6).join('\n')}`)
  return r
}

/** Um arquivo novo em <pasta do vídeo>/editados/, sem sobrescrever: nome-sufixo.mp4, nome-sufixo (2).mp4… */
export function saidaPara(video, sufixo, extensao = '.mp4', pasta) {
  const pastaDoVideo = path.dirname(path.resolve(video))
  const destino = pasta || (path.basename(pastaDoVideo) === 'editados' ? pastaDoVideo : path.join(pastaDoVideo, 'editados'))
  mkdirSync(destino, { recursive: true })
  const base = path.basename(video, path.extname(video)).replace(/-(legendado|sem-pausas|reels|youtube|cortado|sem-legenda)(\s\(\d+\))?$/, '')
  let nome = `${base}-${sufixo}${extensao}`
  for (let i = 2; existsSync(path.join(destino, nome)); i++) nome = `${base}-${sufixo} (${i})${extensao}`
  return path.join(destino, nome)
}

/** "1:02.5", "00:01:02", "62.5" → segundos. */
export function segundos(t) {
  if (typeof t === 'number') return t
  return String(t).split(':').map(Number).reduce((acc, n) => acc * 60 + n, 0)
}
/** segundos → "00:01:02,500" (formato de legenda SRT). */
export function tempoSrt(s) {
  const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, seg = Math.floor(ms / 1000) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`
}
/** O chip de vídeo do Mac (VideoToolbox) grava 3 a 5× mais rápido que o processador; sem ele, x264 no modo rápido. */
const TEM_VIDEOTOOLBOX = (() => {
  try { return execFileSync(FFMPEG, ['-hide_banner', '-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).includes('h264_videotoolbox') } catch { return false }
})()
const VIDEO = TEM_VIDEOTOOLBOX
  ? ['-c:v', 'h264_videotoolbox', '-b:v', '12M', '-maxrate', '16M', '-bufsize', '24M', '-profile:v', 'high']
  : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20']
/** Qualidade de entrega: H.264 + AAC, abre rápido na web (Instagram, YouTube). */
// -fpsmax 30: vídeo de celular a 60 fps sai a 30 (igual no Instagram e no YouTube, e grava na metade do tempo); abaixo de 30 não mexe
export const CODIFICACAO = [...VIDEO, '-fpsmax', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart']

/** Confere se o vídeo gravado tem a duração esperada (tolerância: 1 s ou 2%). Um arquivo curto demais = gravação interrompida. */
export function conferirDuracao(saida, esperado) {
  const obtido = medir(saida).duracao
  if (Math.abs(obtido - esperado) > Math.max(1, esperado * 0.02)) {
    throw new Error(`o resultado saiu com ${obtido.toFixed(1)} s, mas deveria ter ${esperado.toFixed(1)} s: a gravação foi interrompida. Não use ${saida}`)
  }
  return +obtido.toFixed(1)
}

/** Mantém só os intervalos [[ini, fim], …] (em segundos) e emenda tudo num vídeo só, imagem e som juntos. */
export function manterIntervalos(video, intervalos, saida) {
  if (!intervalos.length) throw new Error('nada para manter: os intervalos ficaram vazios')
  const condicao = intervalos.map(([a, b]) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`).join('+')
  const { temAudio } = medir(video)
  const filtros = [`[0:v]select='${condicao}',setpts=N/FRAME_RATE/TB[v]`, ...(temAudio ? [`[0:a]aselect='${condicao}',asetpts=N/SR/TB[a]`] : [])]
  ffmpeg(['-i', video, '-filter_complex', filtros.join(';'), '-map', '[v]', ...(temAudio ? ['-map', '[a]'] : []), ...CODIFICACAO, saida])
  conferirDuracao(saida, intervalos.reduce((soma, [a, b]) => soma + (b - a), 0))
  return saida
}

/** "0:05-0:20, 1:00-1:30" → [[5, 20], [60, 90]] */
export function lerIntervalos(texto) {
  return String(texto).split(',').map((p) => p.trim()).filter(Boolean).map((p) => {
    const [a, b] = p.split(/\s*-\s*/).map(segundos)
    if (!(b > a)) throw new Error(`intervalo inválido: "${p}" (use início-fim, ex.: 0:05-0:20)`)
    return [a, b]
  })
}
