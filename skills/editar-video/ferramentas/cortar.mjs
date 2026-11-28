// Corta trechos do vídeo. Ou mantém só os trechos pedidos (--manter), ou tira os trechos pedidos (--remover).
// Os tempos vêm da transcrição (<nome>-transcricao.txt). O original nunca é alterado: o resultado vai para editados/.
// Uso: node cortar.mjs <video> --manter "0:05-0:20, 1:00-1:30"
//      node cortar.mjs <video> --remover "0:42-0:51"
import { existsSync } from 'node:fs'
import { argumentos, medir, saidaPara, manterIntervalos, lerIntervalos } from './base.mjs'

/** O complemento dos trechos a remover, dentro de [0, duração]. */
function complemento(remover, duracao) {
  const manter = []
  let inicio = 0
  for (const [a, b] of [...remover].sort((x, y) => x[0] - y[0])) {
    if (a > inicio) manter.push([inicio, a])
    inicio = Math.max(inicio, b)
  }
  if (inicio < duracao) manter.push([inicio, duracao])
  return manter
}

try {
  const a = argumentos(), video = a._[0]
  if (!video || !existsSync(video) || (!a.manter && !a.remover)) throw new Error('uso: node cortar.mjs <video> --manter "0:05-0:20" | --remover "0:42-0:51"')
  const { duracao } = medir(video)
  const intervalos = a.manter ? lerIntervalos(a.manter) : complemento(lerIntervalos(a.remover), duracao)
  const saida = manterIntervalos(video, intervalos, saidaPara(video, 'cortado'))
  const total = intervalos.reduce((s, [x, y]) => s + (y - x), 0)
  process.stdout.write(`${JSON.stringify({ ok: true, saida, antes: Math.round(duracao), depois: Math.round(total) }, null, 2)}\n`)
} catch (erro) { process.stderr.write(`ERRO: ${erro.message}\n`); process.exit(1) }
