// Grava as legendas no vídeo (a partir do .srt, que pode ter sido corrigido à mão). Dois estilos:
//   reels:   letras grandes no meio-baixo da tela (fora da área dos botões do Instagram)
//   youtube: legenda clássica, embaixo
// Uso: node legendar.mjs <video> <legenda.srt> [--estilo reels|youtube] [--maiusculas] [--cor #FFFFFF] [--fonte "Helvetica Neue"]
//      [--tarja] (caixa escura semitransparente atrás do texto) [--centro 0.78] (altura do centro da legenda, fração: 0 topo, 1 base)
//      [--sem-normalizar] (não padroniza o volume; o padrão é -14 LUFS)
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { argumentos, medir, ffmpeg, saidaPara, CODIFICACAO, conferirDuracao } from './base.mjs'

function lerSrt(texto) {
  return texto.replace(/\r/g, '').split(/\n\s*\n/).map((bloco) => {
    const linhas = bloco.trim().split('\n'), tempo = linhas.find((l) => l.includes('-->'))
    if (!tempo) return null
    const [ini, fim] = tempo.split('-->').map((t) => t.trim().replace(',', '.'))
    return { ini, fim, texto: linhas.slice(linhas.indexOf(tempo) + 1).join('\\N') }
  }).filter((b) => b && b.texto)
}
/** "00:00:01.500" → "0:00:01.50" (tempo do formato ASS) */
const tempoAss = (t) => { const [h, m, s] = t.split(':'); return `${Number(h)}:${m}:${Number(s).toFixed(2).padStart(5, '0')}` }
/** "#RRGGBB" → "&H00BBGGRR" (cor do formato ASS) */
const corAss = (hex) => { const h = (hex || '#FFFFFF').replace('#', ''); return `&H00${h.slice(4, 6)}${h.slice(2, 4)}${h.slice(0, 2)}`.toUpperCase() }

function montarAss(blocos, { largura, altura }, estilo, opcoes) {
  const reels = estilo === 'reels'
  const tamanho = Math.round(altura * (reels ? 0.052 : 0.048)), contorno = Math.max(2, Math.round(altura * (reels ? 0.006 : 0.003)))
  const margemL = Math.round(largura * 0.08)
  // --centro: põe o centro da legenda nessa altura (ex.: em cima da faixa de uma legenda antiga desfocada)
  const centro = Number(opcoes.centro)
  const margemV = centro > 0 && centro < 1 ? Math.round(altura * (1 - centro) - tamanho * 0.75) : Math.round(altura * (reels ? 0.3 : 0.06))
  // --tarja: BorderStyle 3 = caixa opaca atrás do texto, na cor de fundo (BackColour; aqui preto com ~35% de transparência)
  const borda = opcoes.tarja ? `3,${Math.round(tamanho * 0.28)},0` : `1,${contorno},${reels ? 0 : 1}`
  const fundo = opcoes.tarja ? '&H58000000' : '&H78000000'
  const cabecalho = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${largura}\nPlayResY: ${altura}\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,${opcoes.fonte},${tamanho},${corAss(opcoes.cor)},&H000000FF,${opcoes.tarja ? '&H58000000' : '&H00000000'},${fundo},-1,0,0,0,100,100,0,0,${borda},2,${margemL},${margemL},${margemV},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`
  const limpar = (t) => t.replace(/[{}]/g, '')
  return cabecalho + blocos.map((b) => `Dialogue: 0,${tempoAss(b.ini)},${tempoAss(b.fim)},Default,,0,0,0,,${limpar(opcoes.maiusculas ? b.texto.toUpperCase().replace(/\\N/g, '\\N') : b.texto)}`).join('\n') + '\n'
}

try {
  const a = argumentos(), [video, srt] = a._
  if (!video || !srt || !existsSync(video) || !existsSync(srt)) throw new Error('uso: node legendar.mjs <video> <legenda.srt> [--estilo reels|youtube] [--maiusculas] [--cor #FFFFFF]')
  const medidas = medir(video), estilo = a.estilo || (medidas.altura > medidas.largura ? 'reels' : 'youtube')
  const ass = path.join(mkdtempSync(path.join(os.tmpdir(), 'legenda-')), 'legenda.ass')
  const blocos = lerSrt(readFileSync(srt, 'utf8'))
  writeFileSync(ass, montarAss(blocos, medidas, estilo, { fonte: a.fonte || 'Helvetica Neue', cor: a.cor, maiusculas: Boolean(a.maiusculas), tarja: Boolean(a.tarja), centro: a.centro }))
  const saida = saidaPara(video, 'legendado')
  // é a etapa final: padroniza o volume para redes sociais (-14 LUFS, pico -1 dBTP), para não sair baixo nem estourado
  const volume = a['sem-normalizar'] ? [] : ['-af', 'loudnorm=I=-14:TP=-1:LRA=11']
  ffmpeg(['-i', video, '-vf', `subtitles=filename=${ass}`, ...volume, ...CODIFICACAO, saida])
  const duracao = conferirDuracao(saida, medir(video).duracao)
  process.stdout.write(`${JSON.stringify({ ok: true, saida, duracao, estilo, legendas: blocos.length }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
