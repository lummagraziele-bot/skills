---
name: cuidar-do-espaco
description: Cuida do espaço do Mac. Analisa o disco e propõe, em lotes, o que mandar para o Google Drive (liberando o espaço de verdade), que caches limpar e que duplicados poderiam ir para a Lixeira. Só executa com o ok da pessoa, e tudo pode ser desfeito. Use quando pedirem "cuida do espaço do Mac", "meu Mac está cheio", "libera espaço", "o que posso mandar para o Drive", ou quando o espaço livre estiver baixo.
---

# Cuidar do espaço do Mac

Arrume o Mac como quem arruma uma casa: com calma, mostrando antes e sem jogar nada fora por conta própria.
**Meta:** pelo menos 20 GB livres (mude com a variável `CUIDAR_ESPACO_MINIMO_GB`).

`F` = a pasta `ferramentas/` desta skill (normalmente `~/.claude/skills/cuidar-do-espaco/ferramentas`).

## Antes da primeira vez
- **Google Drive para computador** instalado e conectado (a pasta fica em `~/Library/CloudStorage/GoogleDrive-…/Meu Drive`). Se faltar: com o ok da pessoa, `brew install --cask google-drive`; depois ela abre o app e entra na conta. Com mais de uma conta, defina `CUIDAR_ESPACO_DRIVE` com o caminho da pasta "Meu Drive" certa.
- **Swift do Mac**, para liberar o espaço: já vem com o Homebrew. Se `liberar-do-mac` avisar que falta, com o ok da pessoa, `xcode-select --install`.
- **Node.js** (`brew install node`).

## As ferramentas
Cada uma responde em JSON. Rode um comando por vez, sem `&&`, `;` ou `|`.

| O quê | Comando |
|---|---|
| Analisar (só lê) | `node F/analisar-espaco.mjs` |
| Espaço livre, rápido | `node F/analisar-espaco.mjs --resumo` |
| Mandar para o Drive | `node F/mover-para-drive.mjs "<caminho>" ["<caminho>" …]` |
| Liberar do Mac o que já está no Drive | `node F/liberar-do-mac.mjs` |
| Mandar para a Lixeira | `node F/mandar-para-lixeira.mjs "<caminho>" …` |
| Ver os últimos movimentos / desfazer | `node F/desfazer.mjs` · `node F/desfazer.mjs <id>` |
| Limpar caches | `node F/limpar-caches.mjs --tipo homebrew` · `--tipo npm` |

**Por que existe o "liberar":** um arquivo movido para o Drive sobe para a nuvem, mas **continua ocupando o espaço no Mac**. O `liberar-do-mac` tira essa cópia local. O arquivo continua no Drive e baixa sozinho quando é aberto.

## Passo a passo
1. **Analise** e mostre um quadro curto: o espaço livre, as pastas que mais ocupam e o que dá para liberar.
2. **Proponha um lote por vez**, com no máximo 10 itens, em grupos:
   - 📤 **Para o Drive:** Downloads com mais de 30 dias, vídeos, áudios, PDFs grandes, fotos e documentos antigos. Vão para "Meu Drive/Arquivo do Mac/<pasta de origem>/", com o mesmo caminho.
   - 🧹 **Caches que se refazem sozinhos:** Homebrew e npm.
   - 🗑️ **Talvez Lixeira:** só duplicados exatos (a análise mostra qual cópia fica) e instaladores (.dmg, .pkg) de apps já instalados.

   Para cada item, mostre o nome, o tamanho e uma frase com o porquê. Diga quanto o lote libera.
3. **Espere o ok da pessoa para aquele lote.** Ela pode tirar itens. Sem ok, não mova nada.
4. **Execute só o que ela aprovou.** Depois de mandar para o Drive, espere um pouco e rode `liberar-do-mac.mjs`. O que ainda estiver subindo aparece em `aindaSubindo`: rode de novo mais tarde.
5. **Mostre o resultado:** quanto liberou, onde ficou cada coisa e como desfazer ("é só pedir para trazer de volta").

## Regras
- **Nunca** mexa em: sistema, aplicativos, `~/Library`, pastas de projetos de código, o cofre de notas e o próprio Google Drive. As ferramentas só aceitam arquivos dentro de Downloads, Mesa, Documentos, Filmes, Imagens e Música, mas nem proponha o resto.
- **Lixeira:** só com o ok da pessoa, item por item no lote. **Nunca esvazie a Lixeira:** quem esvazia é ela. Avise que o espaço só volta depois disso.
- Na dúvida se algo é importante (contratos, documentos pessoais, gravações), proponha o **Drive**, nunca a Lixeira.
- Arquivos que pareçam ter dados sensíveis de outras pessoas (pacientes, clientes): não mova. Avise e deixe a pessoa decidir.
- Biblioteca do app Fotos: não mova. Ela é gerenciada pelo próprio Fotos ou pelo Google Fotos.
- Um peso grande que não é arquivo da pessoa, como `~/Library/Application Support/Claude/vm_bundles` (a máquina virtual do modo agente do app Claude), deve ser **explicado**, nunca apagado por script. Quem decide é a pessoa, pelo próprio app.

## Num assistente feito com criar-jarvis
Libere os scripts no `--allowedTools` do servidor, dois por script: `Bash(node <F>/<script>.mjs)` e `Bash(node <F>/<script>.mjs *)`. Assim o assistente roda só esses comandos, e nenhum outro.
