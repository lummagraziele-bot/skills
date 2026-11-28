# criar-jarvis — constituição do projeto

Uma skill do Claude Code (`skills/criar-jarvis/`) que cria assistentes pessoais locais no Mac de outras pessoas (família e amigos), no molde do Jarvis: tela própria (constelação de notas), cofre Obsidian, `claude -p` da conta da pessoa como cérebro.

## Regras invioláveis
- **Nenhum dado pessoal no repositório** (é público): nem nomes, nem e-mails, nem ids de listas, nem caminhos de usuário. Testes e fichas ficam em `.tmp/` (fora do git).
- O script `criar-jarvis.mjs` **nunca sobrescreve** uma pasta existente.
- Nunca `claude --bare`, nunca `ANTHROPIC_API_KEY`: o assistente usa a assinatura da pessoa.
- Só Mac. A skill só instala o necessário (Homebrew, git, Node, Obsidian), sempre com o ok da pessoa.
- A tela da fábrica é **original** (não usa o frontend do protótipo do curso).

## Estrutura
- `README.md`: o guia do Mac zerado até `/criar-jarvis` (o que a pessoa vê no GitHub)
- `skills/criar-jarvis/SKILL.md`: o roteiro (preparar → conferir → entrevistar → ficha → montar → testar → avisos → entregar)
- `skills/criar-jarvis/ferramentas/`:
  - `conferir-mac.sh`: bash puro, roda antes do Node existir
  - `verificar.mjs`: confere o Claude (plano, conectores)
  - `criar-jarvis.mjs`: monta o assistente a partir da ficha
  - `modelo.mjs`: preenche os modelos e valida a ficha
  - `permissoes.mjs`: o settings.json do cofre
- `skills/criar-jarvis/modelo/`: `servidor/`, `frontend/`, `cofre/` (CLAUDE.md e skills com `{{marcadores}}`), `rotinas/`

## Schema da ficha
Documentado no `SKILL.md` (seção 4) e validado em `ferramentas/modelo.mjs` (`validarFicha`).
Marcadores dos modelos: `{{chave}}`, `{{#chave}}…{{/chave}}` (mostra se verdadeiro) e `{{^chave}}…{{/chave}}` (mostra se falso). Chave desconhecida é erro.

## Instância gerada (`~/assistente-<slug>/`)
`config.json` (lido pelo servidor) · `ficha.json` · `app/servidor` · `app/frontend` · `<Agente>/` (o cofre, com git) · `ferramentas/abrir.command` e `parar.command` · `rotinas.json` · `.tmp/`

## Publicação
GitHub `lummagraziele-bot/criar-jarvis` (público). Instalação: `npx -y skills@latest add lummagraziele-bot/criar-jarvis -g -a claude-code -y`. Commits com o e-mail noreply do GitHub.
