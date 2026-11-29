// Desfoca uma faixa horizontal do vídeo, para esconder uma legenda antiga gravada na imagem (ou outro texto).
// As medidas são frações da altura (0 = topo, 1 = base). Depois, a legenda nova com --tarja na mesma altura cobre a mancha.
// Uso: node desfocar-faixa.mjs <video> --topo 0.745 --altura 0.08 [--largura 0.75] [--forca 22]
//   --largura: fração da largura, centralizada (padrão 0.94); use só a largura que a legenda antiga ocupava
import { existsSync } from 'node:fs'
import { argumentos, medir, ffmpeg, saidaPara, CODIFICACAO, conferirDuracao } from './base.mjs'

try {
  const a = argumentos(), video = a._[0], topo = Number(a.topo), altura = Number(a.altura), forca = Number(a.forca || 22), fracaoLargura = Math.min(1, Number(a.largura || 0.94))
  if (!video || !existsSync(video) || !(topo >= 0 && topo < 1) || !(altura > 0 && topo + altura <= 1)) {
    throw new Error('uso: node desfocar-faixa.mjs <video> --topo 0.745 --altura 0.08 [--forca 22]   (frações da altura do vídeo)')
  }
  const { largura, altura: alturaVideo } = medir(video)
  // pares: o codificador H.264 exige dimensões pares
  const par = (n) => Math.max(2, Math.round(n / 2) * 2)
  const y = par(topo * alturaVideo), h = par(altura * alturaVideo), w = par(largura * fracaoLargura), margem = par((largura - w) / 2)
  const filtro = `[0:v]split[base][faixa];[faixa]crop=${w}:${h}:${margem}:${y},boxblur=${forca}:3[borrada];[base][borrada]overlay=${margem}:${y}[v]`
  const saida = saidaPara(video, 'sem-legenda')
  ffmpeg(['-i', video, '-filter_complex', filtro, '-map', '[v]', '-map', '0:a?', ...CODIFICACAO, saida])
  const duracao = conferirDuracao(saida, medir(video).duracao)
  process.stdout.write(`${JSON.stringify({ ok: true, saida, duracao, faixa: { topo, altura, pixels: { y, h } } }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
