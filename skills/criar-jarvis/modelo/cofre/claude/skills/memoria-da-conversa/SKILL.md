---
name: memoria-da-conversa
description: Salva o resumo da conversa atual no cofre (30 Conversas) e atualiza a memória sobre {{pessoa}}. Use quando a conversa terminar, quando ela disser "salva essa conversa", ou quando o sistema pedir o fechamento da conversa.
categorias: [{{categoriaConversas}}]
---

## Passo a passo
1. Se a conversa foi só cumprimento ou teste, **não salve nada** e responda "nada a salvar".
2. Crie `30 Conversas/AAAA-MM-DD - <tema>.md` (`categoria: {{categoriaConversas}}`, `tipo: conversa`) com: **Assuntos**, **Decisões**, **Pendências** (de quem) e **Links** para as notas citadas.
3. Se apareceu algo duradouro sobre {{pessoa}}, atualize [[Sobre {{pessoa}}]].
4. Acrescente uma linha no diário do dia (`40 Diário/AAAA-MM-DD.md`) com o link para a conversa.

## Regras
- Máximo de 15 linhas. Nunca registre senhas, cartões ou dados de saúde de outras pessoas.
