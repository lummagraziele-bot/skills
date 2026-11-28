---
name: aprender-com-conversas
description: Lê as conversas antigas de {{pessoa}} com o Claude (importadas de claude.ai para 30 Conversas/Claude.ai) e propõe o que vale guardar na memória (preferências, projetos, decisões, interesses). Só salva o que a pessoa aprovar. Use quando ela disser "aprende com minhas conversas", "lê minhas conversas do Claude", "o que você aprendeu das conversas" ou depois de uma importação.
categorias: [{{categoriaConversas}}]
---

## Objetivo
Transformar anos de conversas em memória útil, sem encher o cofre de coisas irrelevantes e sem guardar nada que ela não aprove.

## Passo a passo
1. Procure em `30 Conversas/Claude.ai/` as notas com `revisada: false` (Grep). Pegue **no máximo 5 por vez**, das mais recentes para as mais antigas.
2. Leia cada uma e extraia só o que é **duradouro**: preferências, rotinas, projetos em andamento, decisões, pessoas importantes, interesses, coisas que ela pediu para lembrar.
3. Mostre a proposta em lista curta, com a conversa de origem: "Da conversa [[…]]: você prefere estudar de manhã. Guardo?"
4. Salve **só o que ela aprovar**: em [[Sobre {{pessoa}}]] ou numa nota própria de `{{pastaMemoria}}/`, com link para a conversa de origem.
5. Marque as conversas lidas com `revisada: true` no topo da nota (editar a propriedade, nunca apagar a nota).
6. Diga quantas faltam e pergunte se ela quer continuar agora ou depois.

## Regras
- Nunca salve sem aprovação. Nunca apague conversas.
- Nunca guarde senhas, números de documentos ou cartões, nem dados de saúde de outras pessoas que apareçam nas conversas.
- Se uma conversa tiver ideias boas (não só fatos sobre ela), sugira transformá-las em nota permanente (skill `zettelkasten`).
