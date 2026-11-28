#!/bin/bash
# Confere o que a skill editar-video precisa no Mac. NÃO instala nada: lista o que falta e o comando para resolver.
# Uso: bash preparar.sh
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
MODELO="${EDITAR_VIDEO_MODELO:-$HOME/.editar-video/modelos/ggml-large-v3-turbo.bin}"
FALTAS=0
ok()    { printf "OK     %s\n" "$1"; }
falta() { printf "FALTA  %s  →  %s\n" "$1" "$2"; FALTAS=$((FALTAS + 1)); }

[[ "$(uname)" == "Darwin" ]] && ok "macOS" || falta "macOS" "esta skill, por enquanto, só funciona em Mac"
command -v brew >/dev/null && ok "Homebrew" || falta "Homebrew" '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'
FF=""; for p in /opt/homebrew/opt/ffmpeg-full/bin/ffmpeg /usr/local/opt/ffmpeg-full/bin/ffmpeg; do [[ -x "$p" ]] && FF="$p"; done
if [[ -n "$FF" ]] && "$FF" -hide_banner -filters 2>/dev/null | grep -q " subtitles "; then ok "ffmpeg completo (com legendas)"
else falta "ffmpeg completo (com legendas)" "brew install ffmpeg-full   (o ffmpeg comum do Homebrew vem sem legendas)"; fi
command -v whisper-cli >/dev/null && ok "whisper.cpp (transcrição)" || falta "whisper.cpp (transcrição)" "brew install whisper-cpp"
if [[ -s "$MODELO" ]] && [[ $(stat -f%z "$MODELO") -gt 1500000000 ]]; then ok "modelo de voz ($(du -h "$MODELO" | cut -f1))"
else falta "modelo de voz (1,5 GB)" "mkdir -p \"$(dirname "$MODELO")\" && curl -L --fail -o \"$MODELO\" https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin"; fi
LIVRE=$(df -g "$HOME" | tail -1 | awk '{print $4}')
[[ "$LIVRE" -ge 4 ]] && ok "espaço livre: ${LIVRE} GB" || falta "espaço livre (pelo menos 4 GB)" "liberar espaço no Mac"
echo
[[ $FALTAS -eq 0 ]] && echo "PRONTO: nada falta." || echo "FALTAM $FALTAS item(ns). Instale na ordem acima."
