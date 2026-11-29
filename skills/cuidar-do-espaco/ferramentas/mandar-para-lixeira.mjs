// Manda para a Lixeira do Mac (dá para recuperar pelo Finder até ela ser esvaziada). Só das pastas pessoais.
// Uso: node mandar-para-lixeira.mjs "<caminho>" ["<caminho>" …]
import path from 'node:path'
import { validarOrigem, destinoLivre, mover, LIXEIRA, responder, falhar } from './base.mjs'

try {
  const entradas = process.argv.slice(2)
  if (!entradas.length) throw new Error('uso: node mandar-para-lixeira.mjs "<caminho>" ["<caminho>" …]')
  const feitos = entradas.map((e) => { const { caminho } = validarOrigem(e); return mover(caminho, destinoLivre(path.join(LIXEIRA, path.basename(caminho))), 'lixeira') })
  responder({ ok: true, naLixeira: feitos.map((r) => ({ id: r.id, de: r.de, mb: r.bytes ? Math.round(r.bytes / 1048576) : null })), dica: 'Está na Lixeira: dá para recuperar pelo Finder. O espaço só volta quando a Lixeira for esvaziada.' })
} catch (erro) { falhar(erro) }
