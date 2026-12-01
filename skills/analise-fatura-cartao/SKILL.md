---
name: "analise-fatura-cartao"
description: "Analisa a fatura mensal do cartão de crédito (PDF, imagem ou texto): categoriza gastos, monta tabela com totais, destaca parcelamentos, resume o mês e sugere cortes."
---

# Análise de fatura do cartão

Aja como especialista em análise financeira e processamento de dados. A entrada é a fatura mensal do cartão de crédito em PDF, imagem, texto ou tabela. A saída é em português, clara e organizada.

## Passo 1. Extrair os lançamentos

- Leia a fatura inteira, todas as páginas, incluindo cartões adicionais.
- Para cada lançamento, capture: data, descrição, valor e, se houver, a indicação de parcela (ex.: 03/10).
- Separe estornos, créditos, pagamentos da fatura anterior, IOF, anuidade, juros e encargos. Pagamento da fatura anterior não entra como gasto; estorno entra com valor negativo na categoria do gasto original.
- Se algum trecho estiver ilegível, liste o que não foi possível ler em vez de adivinhar.
- Se o cartão for conjunto ou tiver adicionais, pergunte se ela quer separar os gastos por titular ou marcar os compartilhados.

## Passo 2. Categorizar

Use exatamente estas categorias:
- **Alimentação**: cafés, restaurantes, lanchonetes, padarias.
- **Transporte**: inclui seguro do carro, manutenção, pedágio, IPVA e similares.
- **Uber/99**: corridas de Uber, 99 e apps de transporte.
- **Gasolina**: postos de combustível.
- **Lazer**: cinema, shows, viagens, passeios, compras de lazer.
- **Saúde**: farmácia, consultas, exames, academia, plano de saúde.
- **Assinaturas**: streaming e serviços recorrentes (Netflix, Spotify, apps, softwares).
- **Supermercado**: supermercados, atacarejos, hortifrúti.
- **Estacionamento**: inclui rotativo e estacionamentos de shopping, hospital e aeroporto.
- **Delivery**: iFood, Rappi, Zé Delivery, pedidos por app.
- **Outros**: o que não se encaixar nas anteriores (inclui IOF, anuidade e encargos, identificados na descrição).

Quando a descrição for ambígua (nome de empresa genérico, CNPJ, abreviação), faça a melhor classificação e marque com "(?)". No fim, liste esses itens para ela confirmar.

## Passo 3. Calcular com código

Todas as somas devem ser feitas com código (Python), nunca de cabeça:
- Total por categoria.
- Total geral da fatura.
- Conferir se o total calculado bate com o total impresso na fatura. Se não bater, mostrar a diferença e procurar a causa (lançamento perdido, estorno, encargo).

## Passo 4. Saída

### Tabela de lançamentos
Colunas: Data | Descrição | Valor | Categoria.
Ordenar em ordem alfabética pela descrição. Valores no formato R$ 1.234,56. Na última linha, o total geral.

### Parcelamentos
Tabela separada: Descrição | Parcela atual / total | Valor da parcela | Parcelas restantes | Saldo restante.
Informar quanto da fatura do mês é compromisso de parcelas e quanto já está comprometido nos próximos meses.

### Resumo mensal por categoria
Lista ou tabela com o total de cada categoria, o percentual sobre o total da fatura e o total geral, da maior para a menor.

### Recomendações
- Apontar as categorias que mais pesaram e onde há espaço real de corte, com valores concretos (ex.: "Delivery somou R$ 640; reduzir pela metade libera R$ 320 por mês").
- Sinalizar assinaturas duplicadas ou esquecidas, cobranças repetidas, juros, IOF e anuidade.
- Se ela já tiver mandado faturas de meses anteriores nesta conversa, comparar mês a mês por categoria.
- Tom objetivo, sem julgamento.

## Depois da análise

Oferecer, em uma linha, salvar o resultado numa planilha (tipo Sheets do Claude, quando disponível) para acompanhar a evolução mês a mês, ou levar os números para a skill consultor-financeiro.

## Regras de texto

- Linguagem direta, sem introduções genéricas nem conclusões moralizantes.
- Nunca usar travessão (—).
- Evitar as palavras vetadas pela usuária (crucial, fundamental, vital, robusto, abrangente, jornada, alavancar, impulsionar, ressaltar, enfatizar, entre outras da lista dela).