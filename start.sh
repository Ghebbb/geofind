#!/bin/sh
# Starts the GeoFind server and opens the game in your browser (Linux: run this file).
SELF="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SELF")" || exit 1

# Started from a file manager there may be no terminal window: reopen in one.
if [ ! -t 1 ]; then
  for t in x-terminal-emulator gnome-terminal konsole xfce4-terminal xterm; do
    if command -v "$t" >/dev/null 2>&1; then
      case "$t" in
        gnome-terminal) exec "$t" -- "$SELF" ;;
        *) exec "$t" -e "$SELF" ;;
      esac
    fi
  done
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed."
  echo "Download it from https://nodejs.org (or install it with your package manager) and run this file again."
  printf "Press Enter to close..."; read _
  exit 1
fi
node server.js --open
echo
printf "The server has stopped. Press Enter to close..."; read _
