---
name: resumo-do-dia
description: Monta o resumo do dia de {{pessoa}}: compromissos, 3 prioridades, atrasadas{{#gmail}} e e-mails que pedem atenção{{/gmail}}. Use quando a pessoa abrir a tela de manhã, pedir "o que tenho hoje", "resumo do dia" ou "minha agenda".
categorias: [{{categoriaAgenda}}]
---

## Objetivo
Em 1 minuto de leitura, {{pessoa}} sabe o que tem hoje e por onde começar.

## Passo a passo
1. **Agenda de hoje:** {{#ticktick}}TickTick `list_calendar_accounts` → `list_calendars` → `query_calendar_events`, em todos os calendários.{{/ticktick}}{{^ticktick}}Google Calendar: `list_calendars` → `list_events` de cada calendário.{{/ticktick}}
{{#ticktick}}2. **Tarefas:** `list_undone_tasks_by_date` (hoje) e as atrasadas (`list_undone_tasks_by_time_query`). Ignore a lista de avisos "🤖 {{agente}}".
{{/ticktick}}{{#gmail}}3. **E-mails:** siga a skill `emails-relevantes`. Só as últimas 24 h, no máximo 3.
{{/gmail}}4. Escolha as **3 prioridades**: o que tem prazo, o que destrava outras coisas e o que pesa se ficar para amanhã.
5. Fim de semana: mais leve, sem cobrança.

## Formato
**Hoje, <dia da semana> DD/MM**
- 🗓️ compromissos com horário
- ⭐ prioridades: 1) … 2) … 3) …
{{#ticktick}}- ⏰ atrasadas
{{/ticktick}}{{#gmail}}- ✉️ e-mails que pedem atenção
{{/gmail}}
Uma frase final curta e humana.

## Regras
- Escreva **só o resumo**: sem frases sobre o que você está fazendo ("já juntei…", "vou montar…"). Ele fica fixo na tela.
- Se uma fonte falhar, diga qual e siga com o resto.
- Valores financeiros sempre resumidos ("fatura vence dia 10").
