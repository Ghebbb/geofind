#!/bin/bash
# Starts the GeoFind server and opens the game in your browser (macOS: double-click this file).
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed."
  echo "Download it from https://nodejs.org, install it and double-click this file again."
  read -n 1 -s -r -p "Press any key to close..."
  exit 1
fi
node server.js --open
echo
read -n 1 -s -r -p "The server has stopped. Press any key to close..."
