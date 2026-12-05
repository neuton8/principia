#!/usr/bin/env bash
# Install or remove the Principia Deck GNOME Shell extension.
# Usage: install.sh [--remove]
set -u

UUID='principia-deck@neuton8.github.io'
HERE="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
SRC="$HERE/extension"
DEST="$HOME/.local/share/gnome-shell/extensions"
LINK="$DEST/$UUID"

usage() {
  echo "usage: install.sh [--remove]" >&2
}

REMOVE=0
case "${1:-}" in
  '') ;;
  --remove) REMOVE=1 ;;
  *) usage; exit 2 ;;
esac
if [ "$#" -gt 1 ]; then
  usage
  exit 2
fi

case "$HERE" in
  */plugins/cache/*)
    echo "install.sh: this copy is replaced on each principia update. Run ~/.claude/plugins/marketplaces/principia/deck/install.sh or the one in your clone." >&2
    exit 1
    ;;
esac

if ! command -v gsettings >/dev/null 2>&1; then
  echo "install.sh: gsettings not found; is this a GNOME desktop?" >&2
  exit 1
fi

# list_has <key> <uuid>: the gsettings string list holds the uuid.
list_has() {
  [[ "$(gsettings get org.gnome.shell "$1")" == *"'$2'"* ]]
}

# list_add <key> <uuid>: append the uuid when absent.
list_add() {
  list_has "$1" "$2" && return 0
  local v
  v="$(gsettings get org.gnome.shell "$1")"
  v="${v#@as }"
  if [ "$v" = '[]' ]; then
    v="['$2']"
  else
    v="$(printf '%s' "$v" | sed "s/]\$/, '$2']/")"
  fi
  gsettings set org.gnome.shell "$1" "$v"
}

# list_remove <key> <uuid>: drop the uuid and its separator when present.
list_remove() {
  list_has "$1" "$2" || return 0
  local v
  v="$(gsettings get org.gnome.shell "$1")"
  v="${v#@as }"
  v="$(printf '%s' "$v" | sed -e "s/'$2', //" -e "s/, '$2'//" -e "s/'$2'//")"
  [ "$v" = '[]' ] && v='@as []'
  gsettings set org.gnome.shell "$1" "$v"
}

if [ "$REMOVE" = 1 ]; then
  if [ -L "$LINK" ]; then
    rm "$LINK"
  elif [ -e "$LINK" ]; then
    echo "install.sh: $LINK is not a link; leaving it." >&2
    exit 1
  fi
  list_remove enabled-extensions "$UUID"
  echo "Removed $UUID. Log out and back in to unload it."
  exit 0
fi

if [ -e "$LINK" ] && [ ! -L "$LINK" ]; then
  echo "install.sh: $LINK exists and is not a link; move it away first." >&2
  exit 1
fi
mkdir -p "$DEST"
ln -sfn "$SRC" "$LINK"
list_add enabled-extensions "$UUID"
list_remove disabled-extensions "$UUID"
if [ "$(gsettings get org.gnome.shell disable-user-extensions)" = true ]; then
  echo "User extensions are turned off: turn them on in Extension Manager."
fi
echo "Installed $UUID -> $SRC. Log out and back in to load the deck."
exit 0
