# Achados — criar-jarvis

- `claude -p` headless: `claudeMdExcludes` isola os CLAUDE.md das pastas acima. `--setting-sources` não isola e derruba os conectores. `--bare` exige chave de API.
- Liberação de MCP (TickTick, Gmail…) só funciona por `--allowedTools` na linha de comando. O `deny` do settings.json funciona e tira a ferramenta da lista.
- Rotinas na nuvem: cron em UTC; para avisos tarde da noite, a hora UTC vira o dia (o script ajusta os dias da semana).
- Várias consultas `claude -p` em paralelo (abertura, resumo, agenda, tarefas) podem levar 30 a 80 s ou falhar. Há uma nova tentativa automática e o card mostra "tentar de novo".
- O resumo do dia pode vir com narração ("já juntei…"). A skill pede só o resumo, e o servidor guarda só o texto depois da última ferramenta.
- Homebrew em Mac Intel fica em `/usr/local`, não em `/opt/homebrew`.
- Instalador oficial do Claude Code (docs atuais): `curl -fsSL https://claude.ai/install.sh | bash` (atualiza sozinho).
