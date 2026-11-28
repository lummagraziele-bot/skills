#!/bin/bash
# Confere o que o Mac já tem para receber um assistente. NÃO instala nada: só lista o que falta e o comando para instalar.
# Funciona antes de existir Node (é bash puro). Uso: bash conferir-mac.sh
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
FALTAS=0

ok()    { printf "OK     %s\n" "$1"; }
falta() { printf "FALTA  %s  →  %s\n" "$1" "$2"; FALTAS=$((FALTAS + 1)); }

[[ "$(uname)" == "Darwin" ]] && ok "macOS $(sw_vers -productVersion)" || falta "macOS" "esta skill só funciona em Mac"

if command -v brew >/dev/null; then ok "Homebrew $(brew --version | head -1 | cut -d' ' -f2)"
else falta "Homebrew" '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'; fi

if xcode-select -p >/dev/null 2>&1 && command -v git >/dev/null; then ok "git (ferramentas da Apple)"
else falta "git (ferramentas da Apple)" "xcode-select --install"; fi

NODE_MAIOR=$(node -v 2>/dev/null | sed 's/v\([0-9]*\).*/\1/')
if [[ -n "$NODE_MAIOR" && "$NODE_MAIOR" -ge 20 ]]; then ok "Node $(node -v)"
else falta "Node 20 ou mais" "brew install node"; fi

if command -v claude >/dev/null; then ok "Claude Code $(claude --version 2>/dev/null | head -1)"
else falta "Claude Code" "curl -fsSL https://claude.ai/install.sh | bash   (depois: abrir um Terminal novo e rodar claude para fazer login)"; fi

if [[ -d "/Applications/Obsidian.app" ]]; then ok "Obsidian"
else falta "Obsidian" "brew install --cask obsidian"; fi

if [[ -z "$ANTHROPIC_API_KEY" ]] && ! grep -qs "ANTHROPIC_API_KEY" ~/.zshrc ~/.zprofile ~/.bash_profile ~/.bashrc; then ok "sem ANTHROPIC_API_KEY (vai usar o plano da pessoa)"
else falta "remover ANTHROPIC_API_KEY" "apagar a linha da chave em ~/.zshrc ou ~/.zprofile (com ela o Claude cobra da API, não do plano)"; fi

echo
if [[ $FALTAS -eq 0 ]]; then echo "PRONTO: nada falta."; else echo "FALTAM $FALTAS item(ns). Instale na ordem acima (Homebrew primeiro)."; fi
