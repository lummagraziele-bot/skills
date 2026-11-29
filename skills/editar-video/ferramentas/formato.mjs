// Deixa o vídeo no formato de entrega:
//   --reels   → 1080×1920 (Reels, Shorts, TikTok). Vídeo deitado: --modo desfocado (padrão: o vídeo inteiro sobre um fundo
//               desfocado dele mesmo) ou --modo recorte (corta o centro e preenche a tela em pé).
//   --youtube → 1920×1080. Vídeo em pé vira deitado com fundo desfocado.
// Uso: node formato.mjs <video> --reels [--modo desfocado|recorte]   |   node formato.mjs <video> --youtube
import { existsSync } from 'node:fs'
import { argumentos, medir, ffmpeg, saidaPara, CODIFICACAO, conferirDuracao } from './base.mjs'

function filtro(alvoL, alvoA, { largura, altura }, modo) {
  const mesmoSentido = (alvoA > alvoL) === (altura > largura)
  if (mesmoSentido) return `scale=${alvoL}:${alvoA}:force_original_aspect_ratio=decrease,pad=${alvoL}:${alvoA}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`
  if (modo === 'recorte') return `scale=${alvoL}:${alvoA}:force_original_aspect_ratio=increase,crop=${alvoL}:${alvoA},setsar=1`
  return `split[a][b];[a]scale=${alvoL}:${alvoA}:force_original_aspect_ratio=increase,crop=${alvoL}:${alvoA},boxblur=25:3[fundo];` +
    `[b]scale=${alvoL}:${alvoA}:force_original_aspect_ratio=decrease[frente];[fundo][frente]overlay=(W-w)/2:(H-h)/2,setsar=1`
}

try {
  const a = argumentos(), video = a._[0]
  if (!video || !existsSync(video) || (!a.reels && !a.youtube)) throw new Error('uso: node formato.mjs <video> --reels [--modo desfocado|recorte] | --youtube')
  const [l, h, nome] = a.reels ? [1080, 1920, 'reels'] : [1920, 1080, 'youtube']
  const saida = saidaPara(video, nome)
  ffmpeg(['-i', video, '-filter_complex', `[0:v]${filtro(l, h, medir(video), a.modo)}[v]`, '-map', '[v]', '-map', '0:a?', ...CODIFICACAO, saida])
  const duracao = conferirDuracao(saida, medir(video).duracao)
  process.stdout.write(`${JSON.stringify({ ok: true, saida, duracao, formato: `${l}x${h}` }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
