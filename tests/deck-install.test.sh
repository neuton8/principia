#!/usr/bin/env bash
# S8.1 to S8.4, X1, X2: deck/install.sh links the extension and enables it.
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

pass=0
fail=0
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

UUID=principia-deck@neuton8.github.io
LINK="$tmp/home/.local/share/gnome-shell/extensions/$UUID"

ok() {
  echo "ok $1"
  pass=$((pass + 1))
}

bad() {
  echo "FAIL $1: $2"
  fail=$((fail + 1))
}

# A fake gsettings, so the real one and the real settings are never touched.
mkdir -p "$tmp/bin" "$tmp/home" "$tmp/gs"
cat > "$tmp/bin/gsettings" <<'EOF'
#!/usr/bin/env bash
# fake gsettings: get|set org.gnome.shell <key> [value]
d="$GS_DIR"; mkdir -p "$d"
case "$1" in
  get) if [ -f "$d/$3" ]; then cat "$d/$3"; elif [ "$3" = disable-user-extensions ]; then echo false; else echo '@as []'; fi ;;
  set) printf '%s\n' "$4" > "$d/$3" ;;
  *) exit 1 ;;
esac
EOF
chmod +x "$tmp/bin/gsettings"

# run <script> [args]: run the script in the sandbox; sets out and rc.
run() {
  out="$(HOME="$tmp/home" GS_DIR="$tmp/gs" PATH="$tmp/bin:$PATH" bash "$@" 2>&1)"
  rc=$?
}

# S8.1: first install links the folder, enables the uuid, tells the user to log out.
run "$ROOT/deck/install.sh"
target="$(readlink "$LINK" 2>/dev/null)"
enabled="$(cat "$tmp/gs/enabled-extensions" 2>/dev/null)"
if [ "$rc" = 0 ] && [ "$target" = "$ROOT/deck/extension" ] \
  && [[ "$enabled" == *"'$UUID'"* ]] && [[ "$out" == *"Log out"* ]]; then
  ok S8.1
else
  bad S8.1 "rc=$rc link='$target' enabled='$enabled' out='$out'"
fi

# S8.2: a second install changes nothing and does not duplicate the uuid.
run "$ROOT/deck/install.sh"
target2="$(readlink "$LINK" 2>/dev/null)"
count="$(grep -o "'$UUID'" "$tmp/gs/enabled-extensions" 2>/dev/null | wc -l)"
if [ "$rc" = 0 ] && [ "$target2" = "$target" ] && [ "$target2" = "$ROOT/deck/extension" ] && [ "$count" = 1 ]; then
  ok S8.2
else
  bad S8.2 "rc=$rc link='$target2' count=$count out='$out'"
fi

# S8.3: --remove deletes the link and the uuid.
run "$ROOT/deck/install.sh" --remove
enabled="$(cat "$tmp/gs/enabled-extensions" 2>/dev/null)"
if [ "$rc" = 0 ] && [ ! -e "$LINK" ] && [ ! -L "$LINK" ] && [[ "$enabled" != *"'$UUID'"* ]]; then
  ok S8.3
else
  bad S8.3 "rc=$rc enabled='$enabled' out='$out'"
fi

# S8.4: a real folder at the link path is never replaced.
mkdir -p "$LINK"
run "$ROOT/deck/install.sh"
if [ "$rc" = 1 ] && [ -d "$LINK" ] && [ ! -L "$LINK" ] && [[ "$out" == *"$LINK"* ]]; then
  ok S8.4
else
  bad S8.4 "rc=$rc out='$out'"
fi
rmdir "$LINK" 2>/dev/null

# X1 (A2): a copy inside the plugin cache refuses to install.
rm -rf "$tmp/gs" "$tmp/home"
mkdir -p "$tmp/gs" "$tmp/home/.claude/plugins/cache/principia/principia/0.23.0"
cp -r "$ROOT/deck" "$tmp/home/.claude/plugins/cache/principia/principia/0.23.0/deck"
run "$tmp/home/.claude/plugins/cache/principia/principia/0.23.0/deck/install.sh"
if [ "$rc" = 1 ] && [[ "$out" == *"plugins/marketplaces/principia"* ]] && [ ! -e "$LINK" ] && [ ! -L "$LINK" ]; then
  ok X1
else
  bad X1 "rc=$rc out='$out'"
fi

# X2 (A3): the uuid leaves disabled-extensions and joins enabled-extensions.
rm -rf "$tmp/gs" "$tmp/home"
mkdir -p "$tmp/gs" "$tmp/home"
echo "['$UUID']" > "$tmp/gs/disabled-extensions"
echo "['other@x']" > "$tmp/gs/enabled-extensions"
run "$ROOT/deck/install.sh"
enabled="$(cat "$tmp/gs/enabled-extensions" 2>/dev/null)"
disabled="$(cat "$tmp/gs/disabled-extensions" 2>/dev/null)"
if [ "$rc" = 0 ] && [ "$enabled" = "['other@x', '$UUID']" ] && [ "$disabled" = "@as []" ]; then
  ok X2
else
  bad X2 "rc=$rc enabled='$enabled' disabled='$disabled' out='$out'"
fi

echo "$pass pass, $fail fail"
[ "$fail" = 0 ] || exit 1
