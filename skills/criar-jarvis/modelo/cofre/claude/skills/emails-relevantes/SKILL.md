---
name: emails-relevantes
description: Filtra o Gmail de {{pessoa}} e traz só o que importa. Use quando ela pedir "meus e-mails", "algum e-mail importante?" ou dentro do resumo do dia.
categorias: [{{categoriaAgenda}}]
---

## Entra (prioridade de cima para baixo)
{{emailsEntra}}
- Pessoas reais esperando resposta e e-mails com **prazo**.

## Fica de fora
Newsletters, promoções, marketing e notificações automáticas.

## Passo a passo
1. `search_threads` com consultas como `newer_than:1d -category:promotions -category:social`, combinando os remetentes acima.
2. Para cada e-mail relevante: **quem**, **o quê** em até 8 palavras e **ação/prazo**. No máximo 5.
3. Você **não envia** e-mail. Se ela pedir resposta, crie um **rascunho** e avise.
