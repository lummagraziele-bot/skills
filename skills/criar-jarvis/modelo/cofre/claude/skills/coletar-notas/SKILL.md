---
name: coletar-notas
description: Coleta as notas rápidas que {{pessoa}} salvou no celular e lança no cofre do Obsidian. Use quando ela disser "coleta minhas notas", "puxa minhas notas" ou "lança as notas do dia".
categorias: [{{primeiraCategoria}}]
---

## Passo a passo
{{#ticktick}}1. No TickTick, abra a lista **"📥 Caixa de entrada {{agente}}"** (id `{{listaEntrada}}`) com `get_project_with_undone_tasks`.
{{/ticktick}}{{^ticktick}}1. Peça que ela cole aqui as notas do dia (ou diga onde estão).
{{/ticktick}}2. Para cada nota: crie um arquivo em `00 Caixa de entrada/` com as propriedades do padrão (`tipo: entrada`, a `categoria` mais provável). O título é a ideia em poucas palavras. O corpo é o texto dela, **sem mudar o sentido**.
3. Acrescente 1 ou 2 links (nota relacionada já existente, ou o mapa da categoria).
{{#ticktick}}4. Marque a nota no TickTick com a tag `coletada` (`update_task`). **Nunca apague.**
{{/ticktick}}5. Mostre o que foi lançado e sugira qual nota merece virar permanente (skill `zettelkasten`).
