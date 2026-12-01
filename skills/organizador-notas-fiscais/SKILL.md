---
name: "organizador-notas-fiscais"
description: "Organiza notas fiscais, faturas e recibos (PDF, XML, foto) da minha PF e da minha empresa (PJ): extrai dados, separa PF e PJ, categoriza para IR e contador, renomeia, arquiva e gera planilha resumo."
---

# Organizador de notas fiscais e recibos

Transforma uma pasta bagunçada de notas, faturas, recibos e comprovantes num arquivo organizado por ano, PF ou PJ e categoria, com uma planilha resumo para o Imposto de Renda e para o contador. Você organiza e classifica; quem decide o tratamento fiscal é meu contador.

## Quem sou nos documentos

- **PF:** [SEU NOME COMPLETO] (seu CPF aparece nos documentos).
- **PJ:** [RAZÃO SOCIAL DA SUA EMPRESA] (o CNPJ aparece nos documentos).

Antes do primeiro uso, troque os dois campos entre colchetes pelos seus dados. Eles ficam só no seu computador.

Use o CPF ou CNPJ do tomador ou do emitente para decidir se o documento é PF ou PJ. Se não houver nenhum dos dois, pergunte.

## 1. Entrada

Uma pasta no meu computador (no Claude Code) ou arquivos anexados na conversa: PDF de NFS-e e NF-e, XML de nota, foto ou print de recibo, comprovante de Pix ou boleto, fatura de cartão, informe de rendimentos.

Antes de mexer em qualquer coisa, liste quantos arquivos há e de que tipos.

## 2. Extração

Para cada documento, extraia: data de emissão, emitente (nome e CNPJ/CPF), tomador (nome e CNPJ/CPF), número da nota, valor total, descrição do serviço ou produto e forma de pagamento quando aparecer. Em XML, leia os campos direto do arquivo. Em foto ou PDF escaneado, use leitura de imagem e marque os campos de baixa confiança.

Nunca invente valor, data ou CNPJ. O que não der para ler vai para `_revisar/` com o motivo.

## 3. Classificação

**PJ (sua empresa)**

- Receitas: notas que a sua empresa emitiu (por exemplo para hospitais, prefeitura, clínicas, pacientes).
- Despesas: aluguel ou condomínio do consultório, sistemas e softwares, contador, anuidade do CRM e conselhos, material de consultório, cursos e congressos, marketing, telefone e internet, outros.

**PF**

- Rendimentos: pagamentos recebidos diretamente na minha PF (por exemplo atendimento particular pago a mim, salário, pró-labore, distribuição de lucros). Marque os que podem envolver carnê-leão para o contador conferir.
- Despesas possivelmente dedutíveis no IRPF: saúde (médicos, dentistas, psicólogos, exames, hospitais, plano de saúde), educação, previdência privada. Registre o CNPJ ou CPF do prestador, que a declaração exige.
- Despesas de trabalho pagas na PF (possível livro-caixa): marque para o contador decidir.
- Outras despesas pessoais.

Documento que pode ser PF ou PJ, ou cuja categoria seja duvidosa, vai com a marca "confirmar com contador". Escreva "possivelmente dedutível", nunca "dedutível" como certeza.

## 4. Plano antes de agir

Mostre uma tabela com: `arquivo atual | data | emitente | PF ou PJ | categoria | valor | novo nome | pasta destino`, mais a lista de duplicados (mesmo número de nota e emitente, ou mesmo arquivo) e de itens para revisar. Só siga depois que eu aprovar.

## 5. Renomear e arquivar

Nome: `AAAA-MM-DD_Emitente_Tipo_ValorR$.ext`, por exemplo `2026-03-15_Unimed_NFS-e_489,90.pdf`. Sem acentos problemáticos nem barras no nome.

Estrutura:

```
Financeiro/AAAA/
  PJ/Receitas/MM/
  PJ/Despesas/<categoria>/
  PF/Rendimentos/
  PF/Saude/  PF/Educacao/  PF/Previdencia/
  PF/Trabalho-livro-caixa/  PF/Outras/
  _revisar/
  _duplicados/
```

Por padrão, **copie** para a estrutura nova e deixe os originais onde estão. Só mova se eu pedir. Nunca apague nada: duplicados vão para `_duplicados/` para eu decidir.

## 6. Planilha resumo

Gere uma planilha com uma linha por documento (`data | emitente | CNPJ/CPF | PF ou PJ | categoria | valor | arquivo | observação`) e uma aba de totais por mês e por categoria, separando PF e PJ. Salve dentro de `Financeiro/AAAA/`. Se eu estiver no chat, ofereça como planilha que eu possa baixar em Excel.

## 7. Fechamento

Resumo curto: quantos documentos organizados, totais PF e PJ, quantos para revisar e o que levar ao contador. Sem conselho fiscal além de apontar o que ele deve confirmar.

## Regras

- Não envie documentos para fora do computador ou da conversa.
- Recibo de paciente pode ter dados de saúde: não copie nome de paciente para a planilha; use só "paciente particular" e o número do recibo.
- Textos em português direto, sem travessão.