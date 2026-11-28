# criar-jarvis

Uma skill do **Claude Code** que cria um **assistente pessoal** no Mac de uma pessoa:
- uma tela própria, com as notas como constelações, a órbita de skills, o painel do dia e o chat;
- as notas no **Obsidian**;
- o **Claude Code** como cérebro, rodando no Mac dela e usando a **assinatura Claude dela**.

A skill prepara o computador, entrevista a pessoa, monta o assistente sob medida, testa tudo e liga os avisos no celular (via TickTick).

> **Requisitos:** um Mac e uma assinatura Claude (Pro ou Max) da própria pessoa.

---

## Passo a passo num Mac zerado

Abra o **Terminal**: aperte `⌘ + Espaço`, digite **Terminal** e aperte Enter.
Em cada passo, copie a linha, cole no Terminal (`⌘ + V`) e aperte Enter.

### 1. Homebrew (o instalador de programas do Mac)
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```
- Ele pede a **senha do Mac**. Ao digitar, nada aparece na tela, e isso é normal. Aperte Enter no fim.
- Se perguntar, aperte Enter para confirmar. Ele instala também as ferramentas da Apple, o que pode levar alguns minutos.

Depois, para o Terminal encontrar o Homebrew:
```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile && eval "$(/opt/homebrew/bin/brew shellenv)"
```
> Mac antigo, com processador Intel: troque `/opt/homebrew` por `/usr/local` nas duas linhas acima.

Para conferir: `brew --version` deve mostrar um número de versão.

### 2. Node.js (o motor do servidor do assistente)
```bash
brew install node
```
Para conferir: `node -v` deve mostrar `v20` ou mais.

### 3. Claude Code
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
O instalador não mostra progresso. Espere aparecer a mensagem de sucesso, **feche o Terminal e abra de novo**.
Para conferir: `claude --version`.

### 4. A skill criar-jarvis
```bash
npx -y skills@latest add lummagraziele-bot/criar-jarvis -g -a claude-code -y
```

### 5. Entrar e criar o assistente
```bash
claude
```
- Na primeira vez, ele pede para entrar: escolha a conta **Claude (assinatura)** e faça login **com a conta da pessoa** no navegador.
- Depois, digite:
```
/criar-jarvis
```
A partir daqui a skill conduz tudo:
1. instala o que ainda faltar (Obsidian e outros), sempre pedindo o ok;
2. faz a entrevista;
3. monta o assistente;
4. testa;
5. liga os avisos.

---

## O que fica no Mac da pessoa
| Onde | O quê |
|---|---|
| `~/assistente-<nome>/` | O assistente: tela, servidor, cofre de notas e atalhos |
| `~/assistente-<nome>/<Nome>/` | O cofre do Obsidian (o cérebro), com histórico para desfazer |
| Mesa | O atalho **<Nome>**: dois cliques abrem o assistente |
| `~/.criar-jarvis/fichas/` | A ficha da entrevista (fica só no Mac da pessoa) |

## Segurança
- O assistente **nunca apaga** nada, **nunca envia** e-mail (só cria rascunho) e **nunca conclui** tarefa sem confirmação. As ferramentas de apagar ficam bloqueadas.
- Tudo roda **localmente**. O servidor só aceita conexões do próprio Mac.
- Nenhum dado da pessoa sai do computador dela por causa desta skill.
