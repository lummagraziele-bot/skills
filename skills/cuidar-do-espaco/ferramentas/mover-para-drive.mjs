// Move arquivos ou pastas (só das pastas pessoais) para "Meu Drive/Arquivo do Mac/<pasta de origem>/…", mantendo o caminho.
// Nunca sobrescreve. Cada movimento fica registrado e pode ser desfeito (desfazer.mjs).
// Depois de mover, o Drive envia para a nuvem; para liberar o espaço na hora: Finder → botão direito → "Remover download".
// Uso: node mover-para-drive.mjs "<caminho>" ["<caminho>" …]
import { existsSync } from 'node:fs'
import path from 'node:path'
import { validarOrigem, destinoLivre, mover, ARQUIVO_DO_MAC, DRIVE, exigirDrive, responder, falhar } from './base.mjs'

try {
  const entradas = process.argv.slice(2)
  if (!entradas.length) throw new Error('uso: node mover-para-drive.mjs "<caminho>" ["<caminho>" …]')
  exigirDrive()
  if (!existsSync(DRIVE)) throw new Error('o Google Drive do Mac não está disponível (o app Google Drive está aberto?)')
  const feitos = entradas.map((e) => {
    const { caminho, raiz } = validarOrigem(e)
    const para = destinoLivre(path.join(ARQUIVO_DO_MAC, path.basename(raiz), path.relative(raiz, caminho)))
    return mover(caminho, para, 'drive')
  })
  responder({ ok: true, movidos: feitos.map((r) => ({ id: r.id, de: r.de, para: r.para, mb: r.bytes ? Math.round(r.bytes / 1048576) : null })), dica: 'Para liberar o espaço na hora: Finder → Google Drive → Arquivo do Mac → botão direito → "Remover download".' })
} catch (erro) { falhar(erro) }
