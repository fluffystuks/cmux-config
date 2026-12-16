#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}"
CMUX_TARGET="$CONFIG_DIR/cmux"
GHOSTTY_TARGET="$CONFIG_DIR/ghostty"
BACKUP_SUFFIX=".bak.$(date +%Y%m%d%H%M%S)"

link_file() {
  local src="$1"
  local dst="$2"

  mkdir -p "$(dirname "$dst")"
  if [ -e "$dst" ] && [ ! -L "$dst" ]; then
    mv "$dst" "${dst}${BACKUP_SUFFIX}"
    echo "Backed up $dst -> ${dst}${BACKUP_SUFFIX}"
  elif [ -L "$dst" ]; then
    rm -f "$dst"
  fi
  ln -s "$src" "$dst"
  echo "Linked $dst -> $src"
}

mkdir -p "$CMUX_TARGET/sidebars" "$GHOSTTY_TARGET"

link_file "$REPO_DIR/cmux/cmux.json" "$CMUX_TARGET/cmux.json"
link_file "$REPO_DIR/cmux/open-education.py" "$CMUX_TARGET/open-education.py"
link_file "$REPO_DIR/cmux/sidebar.template.js" "$CMUX_TARGET/sidebar.template.js"
link_file "$REPO_DIR/cmux/update-limits.py" "$CMUX_TARGET/update-limits.py"

link_file "$REPO_DIR/ghostty/config" "$GHOSTTY_TARGET/config"
link_file "$REPO_DIR/ghostty/shaders" "$GHOSTTY_TARGET/shaders"

if [ ! -f "$CMUX_TARGET/local.json" ] && [ -f "$REPO_DIR/cmux/local.example.json" ]; then
  cp "$REPO_DIR/cmux/local.example.json" "$CMUX_TARGET/local.json"
  echo "Created $CMUX_TARGET/local.json from template"
fi

chmod +x "$REPO_DIR/cmux/open-education.py" "$REPO_DIR/cmux/update-limits.py"

if command -v python3 >/dev/null 2>&1; then
  python3 "$CMUX_TARGET/update-limits.py" --force || true
  if [ "$(uname -s)" = Darwin ]; then
    bash "$REPO_DIR/cmux/install-agent.sh"
  fi
fi

if command -v cmux >/dev/null 2>&1 && cmux reload-config >/dev/null 2>&1; then
  echo "Done! cmux configuration reloaded."
else
  echo "Done! Open or restart cmux to apply the configuration."
fi
