# Tarefas — criar-jarvis

## Versão 1
- [x] Molde genérico: servidor configurável (config.json), tela original (constelação), cofre com marcadores, 8 skills, rotinas
- [x] Script determinístico `criar-jarvis.mjs` (valida a ficha, porta livre, nunca sobrescreve, cron em UTC com virada de dia)
- [x] Conferidores: `conferir-mac.sh` (antes do Node) e `verificar.mjs` (Claude: plano e conectores)
- [x] Teste completo com uma instância fictícia (conversa, tela, skills, notas, painel)
- [x] Guia do Mac zerado (README) e skill instalável por `npx skills add`
- [ ] Primeira instalação real (família/amigos) e ajustes a partir dela

## Ideias para depois
- [ ] Comando para **atualizar** o app de um assistente já instalado (sem tocar no cofre)
- [ ] Busca da agenda por API direta (mais rápida que via Claude)
