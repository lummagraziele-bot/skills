#!/bin/bash
# Liga (ou desliga) o servidor do assistente sozinho quando o Mac inicia, e o religa se ele cair (launchd, só do usuário).
# Uso: bash ligar-sozinho.sh ativar|desativar <rotulo> <caminho do servidor.mjs> <arquivo de log>
# Ex.: bash ligar-sozinho.sh ativar local.assistente.luna ~/assistente-luna/app/servidor/servidor.mjs ~/assistente-luna/.tmp/servidor.log
set -e
ACAO="$1"; ROTULO="$2"; SERVIDOR="$3"; LOG="$4"
PLIST="$HOME/Library/LaunchAgents/$ROTULO.plist"
[[ "$ROTULO" =~ ^[a-zA-Z0-9.-]+$ ]] || { echo "rótulo inválido (use letras, números, ponto e hífen)"; exit 1; }

if [[ "$ACAO" == "desativar" ]]; then
  launchctl bootout "gui/$(id -u)/$ROTULO" 2>/dev/null || true
  [[ -f "$PLIST" ]] && mv "$PLIST" "$PLIST.desativado" && echo "Desativado (o arquivo ficou em $PLIST.desativado)." || echo "Já estava desativado."
  exit 0
fi
[[ "$ACAO" == "ativar" && -f "$SERVIDOR" && -n "$LOG" ]] || { echo "uso: bash ligar-sozinho.sh ativar|desativar <rotulo> <servidor.mjs> <log>"; exit 1; }
NODE="$(command -v node || echo /opt/homebrew/bin/node)"
mkdir -p "$HOME/Library/LaunchAgents" "$(dirname "$LOG")"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$ROTULO</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$SERVIDOR</string></array>
  <key>WorkingDirectory</key><string>$(dirname "$SERVIDOR")</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:/usr/bin:/bin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict></plist>
PLIST
plutil -lint "$PLIST" >/dev/null
launchctl bootout "gui/$(id -u)/$ROTULO" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Ativado: o assistente liga sozinho com o Mac ($ROTULO)."
