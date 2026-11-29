// Desfaz um movimento (do Drive ou da Lixeira de volta para o lugar original). Sem argumento: lista os últimos movimentos.
// Uso: node desfazer.mjs [<id> | ultimo]
import { existsSync } from 'node:fs'
import { lerRegistro, registrarDesfeito, destinoLivre, mover, responder, falhar } from './base.mjs'

try {
  const alvo = process.argv[2], registro = lerRegistro()
  const desfeitos = new Set(registro.filter((r) => r.tipo === 'desfeito').map((r) => r.desfez))
  const pendentes = registro.filter((r) => r.tipo !== 'desfeito' && !desfeitos.has(r.id))
  if (!alvo) { responder({ ultimos: pendentes.slice(-15).reverse().map(({ id, quando, tipo, de, para }) => ({ id, quando, tipo, de, para })) }); process.exit(0) }
  const r = alvo === 'ultimo' ? pendentes.at(-1) : pendentes.find((x) => x.id === alvo)
  if (!r) throw new Error('movimento não encontrado (ou já desfeito)')
  if (!existsSync(r.para)) throw new Error(`o arquivo não está mais em ${r.para} (a Lixeira foi esvaziada?)`)
  const volta = destinoLivre(r.de)
  mover(r.para, volta, 'volta'); registrarDesfeito(r)
  responder({ ok: true, voltouPara: volta })
} catch (erro) { falhar(erro) }
