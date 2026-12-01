# Skills para o Claude Code

Skills prontas para instalar no **Claude Code**, em português.

| Skill | O que faz | Sistema |
|---|---|---|
| [**editar-video**](skills/editar-video/SKILL.md) | Edita **Reels, Shorts e YouTube** no próprio Mac: tira pausas, corta pela fala, legenda automática em português, 9:16 ou 16:9, capítulos e descrição do YouTube | Mac |
| [**cuidar-do-espaco**](skills/cuidar-do-espaco/SKILL.md) | Mantém o Mac com **espaço livre**: analisa o disco, manda arquivos antigos para o Google Drive (liberando o espaço de verdade), limpa caches e sugere duplicados. Sempre pede o ok, e tudo pode ser desfeito | Mac |
| [**criar-jarvis**](skills/criar-jarvis/SKILL.md) | Cria um **assistente pessoal** local (tela com constelação de notas, cofre Obsidian, Claude Code como cérebro, avisos no celular) | Mac · Windows em breve |

### Organização, finanças e estudo
Estas funcionam no Claude Code e também no claude.ai (envie a pasta da skill em Configurações > Skills).

| Skill | O que faz |
|---|---|
| [**consultor-financeiro**](skills/consultor-financeiro/SKILL.md) | Diagnóstico financeiro, plano de quitação de dívidas, alocação da renda e simulações de 6 e 12 meses |
| [**analise-fatura-cartao**](skills/analise-fatura-cartao/SKILL.md) | Lê a fatura do cartão, categoriza os gastos, mostra parcelamentos e sugere cortes |
| [**organizador-notas-fiscais**](skills/organizador-notas-fiscais/SKILL.md) | Organiza notas, recibos e faturas em PF e PJ, para o IR e o contador (preencha seu nome e sua empresa antes) |
| [**organizador-de-arquivos**](skills/organizador-de-arquivos/SKILL.md) | Arruma pastas do computador: acha duplicados, propõe estrutura e nomes, e só move depois do seu ok |
| [**pesquisa-de-preco**](skills/pesquisa-de-preco/SKILL.md) | Acha o menor custo real de um produto e confere promoção falsa, golpe, juros e pontos |
| [**dump-mental**](skills/dump-mental/SKILL.md) | Transforma um despejo de tarefas e preocupações em tabela priorizada e três decisões |
| [**procrastinacao-cirurgica**](skills/procrastinacao-cirurgica/SKILL.md) | Para a tarefa que está sendo empurrada: primeiro passo de 2 a 5 min e um sprint de 15 min |
| [**socio-estrategico**](skills/socio-estrategico/SKILL.md) | Sócio provocador para decisões importantes: questiona premissas e mostra pontos cegos |
| [**criar-aulas**](skills/criar-aulas/SKILL.md) | Roteiro de aula em slides para profissionais da saúde, com visuais e pontos-chave |
| [**plano-de-estudo-pareto**](skills/plano-de-estudo-pareto/SKILL.md) | Plano de estudo focado no que mais cai e mais importa |
| [**estudo-de-texto-pdf**](skills/estudo-de-texto-pdf/SKILL.md) | Estudo guiado de um texto ou PDF |
| [**explicacao-por-niveis**](skills/explicacao-por-niveis/SKILL.md) | Explica um tema do básico ao avançado |
| [**jogo-de-estudo**](skills/jogo-de-estudo/SKILL.md) | Transforma um texto num jogo de 10 perguntas com pontuação |
| [**traducao-editorial-livro**](skills/traducao-editorial-livro/SKILL.md) | Tradução editorial de livros |
| [**revisao-de-documento**](skills/revisao-de-documento/SKILL.md) | Revisão de documentos |
| [**foto-realista-novo-cenario**](skills/foto-realista-novo-cenario/SKILL.md) | Escreve o prompt para colocar você na roupa, pose e cenário de uma foto modelo |
| [**edicao-de-video**](skills/edicao-de-video/SKILL.md) | Edição de vídeo com animações (HyperFrames), efeitos sonoros e corte de silêncios |

> **Requisitos:** um Mac e uma assinatura Claude (Pro ou Max) da própria pessoa.

---

## 1. Preparar um Mac zerado
Abra o **Terminal** (`⌘ + Espaço`, digite **Terminal**, Enter). Em cada passo, copie a linha, cole (`⌘ + V`) e aperte Enter.

**Homebrew** (o instalador de programas do Mac):
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```
Ele pede a **senha do Mac**. Ao digitar, nada aparece na tela, e isso é normal. Depois, para o Terminal encontrar o Homebrew:
```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile && eval "$(/opt/homebrew/bin/brew shellenv)"
```
> Mac antigo, com processador Intel: troque `/opt/homebrew` por `/usr/local`.

**Node.js:**
```bash
brew install node
```

**Claude Code:**
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
Espere a mensagem de sucesso, **feche o Terminal e abra de novo**. Depois rode `claude` e entre com a **sua conta Claude** (assinatura).

## 2. Instalar uma skill
Um comando por skill:
```bash
npx -y skills@latest add lummagraziele-bot/skills -s editar-video -g -a claude-code -y
npx -y skills@latest add lummagraziele-bot/skills -s criar-jarvis -g -a claude-code -y
npx -y skills@latest add lummagraziele-bot/skills -s cuidar-do-espaco -g -a claude-code -y
```
Depois, abra o Claude Code (`claude`) e use a skill pelo nome: `/editar-video`, `/cuidar-do-espaco` ou `/criar-jarvis`.

As outras skills instalam do mesmo jeito, trocando o nome depois de `-s` (por exemplo `-s consultor-financeiro`).

---

## editar-video
Na primeira vez, a skill confere o Mac e instala o que faltar, sempre pedindo o ok:
- **ffmpeg completo:** o motor de edição;
- **whisper.cpp:** a transcrição de fala, local;
- **o modelo de voz em português:** 1,5 GB.

Exemplos do que pedir:
- *"Edita para Reels o vídeo ~/Downloads/aula.mov"*: tira as pausas, deixa em 9:16, transcreve, você confere a legenda e ele grava no vídeo
- *"Tira a parte em que eu falo do exemplo X"*
- *"Faz 3 Reels desse vídeo longo"*
- *"Prepara para o YouTube com capítulos e descrição"*

Tudo fica no Mac: **nenhum vídeo é enviado para fora**. O original nunca é alterado, e os resultados vão para a pasta `editados/`, ao lado do vídeo.

## cuidar-do-espaco
Precisa do app **Google Drive para computador** conectado. A skill confere isso e ajuda a instalar, com o ok da pessoa.

Exemplos do que pedir:
- *"Cuida do espaço do meu Mac"*: ela analisa e mostra um lote de até 10 itens, com o tamanho e o porquê de cada um
- *"Pode mandar, menos o item 3"*
- *"Traz de volta o PDF que foi para o Drive"*

**Segurança:**
- só mexe em Downloads, Mesa, Documentos, Filmes, Imagens e Música;
- nunca apaga nada: o que vai para a Lixeira pode ser recuperado, e só a pessoa esvazia a Lixeira;
- cada movimento fica registrado em `~/.cuidar-do-espaco/` para poder ser desfeito.

## criar-jarvis
`/criar-jarvis` conduz tudo:
1. prepara o Mac (Obsidian etc.);
2. entrevista a pessoa;
3. monta o assistente em `~/assistente-<nome>/`;
4. testa;
5. liga os avisos no celular (TickTick).

| Onde | O quê |
|---|---|
| `~/assistente-<nome>/` | O assistente: tela, servidor, cofre de notas e atalhos |
| `~/assistente-<nome>/<Nome>/` | O cofre do Obsidian, com histórico para desfazer |
| Mesa | O atalho **<Nome>**: dois cliques abrem o assistente |
| `~/.criar-jarvis/fichas/` | A ficha da entrevista (fica só no Mac da pessoa) |

**Segurança:** o assistente **nunca apaga** nada, **nunca envia** e-mail (só cria rascunho) e **nunca conclui** tarefa sem confirmação. Tudo roda localmente.
