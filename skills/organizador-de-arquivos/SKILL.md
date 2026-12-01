---
name: "organizador-de-arquivos"
description: "Organiza pastas do meu computador no Claude Code: analisa a estrutura, acha duplicados, propõe pastas e nomes padronizados e move só depois que eu aprovar, sem apagar nada."
---

# Organizador de arquivos

Arruma pastas bagunçadas (Downloads, Documentos, Área de Trabalho, pastas de estudo e de trabalho). Use no Claude Code, com acesso às pastas do meu computador.

## 1. Escopo

Pergunte só o que faltar: qual pasta, o objetivo (limpar, separar trabalho e pessoal, achar duplicados, padronizar nomes) e se há algo que não pode ser mexido. Nunca saia da pasta combinada.

## 2. Análise

Levante, sem mover nada: total de arquivos e tamanho, tipos mais comuns, subpastas, arquivos muito antigos (sem abrir há mais de 1 ano), arquivos grandes e instaladores (.dmg, .exe, .pkg, .zip) que provavelmente sobram. Leia nome, extensão e data; abra o conteúdo só quando o nome não bastar para classificar.

## 3. Duplicados

Compare por conteúdo (hash, como `shasum` ou `md5`), não só pelo nome. Mostre cada grupo de duplicados com caminhos, datas e tamanho, e sugira qual manter (o mais recente ou o que está na pasta certa).

## 4. Proposta

Sugira uma estrutura baseada no que encontrou. Um ponto de partida (adapte aos seus vínculos de trabalho):

```
Trabalho/
  Emprego-1/  Emprego-2/  Consultorio/  Empresa-PJ/
Ensino/
  Aulas-internos/  Experiencia-Somatica/
Estudos/
  Provas-e-concursos/  Livros/  Artigos/
Financeiro/
Pessoal/
Projetos-IA/
_Arquivo/AAAA/
_revisar/
```

Nomes de arquivo importantes no formato `AAAA-MM-DD_Descricao.ext`. Mostre o plano como tabela `de | para` e o total de movimentos. Só siga depois que eu aprovar; se forem muitos arquivos, faça por lotes e mostre o resultado de cada lote.

## 5. Execução

- Mova ou renomeie só o que foi aprovado.
- **Nunca apague.** O que parecer lixo, duplicado ou antigo vai para `_revisar/` ou `_Arquivo/`, e eu decido depois.
- Antes de mover, salve um registro `organizacao-AAAA-MM-DD.csv` com caminho antigo e novo de cada arquivo, para eu poder desfazer.
- Se um nome de destino já existir, acrescente um número no fim em vez de sobrescrever.

## 6. Resumo

Quantos arquivos foram movidos, quanto espaço está em `_revisar/` e `_duplicados/` esperando minha decisão, e duas ou três regras simples para manter a pasta organizada.

## Documentos sensíveis

Arquivos com dados de pacientes (relatórios, receitas, laudos, prontuários) e documentos pessoais (RG, CPF, contratos, banco) ficam juntos numa pasta própria. Não copie o conteúdo deles para o resumo nem para o registro; use só o nome do arquivo. Nunca envie nada para fora do computador.