#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! node scripts/staff-preview.mjs --serve; then
  if [[ -f .staff-preview/Continua-Staff.html ]]; then
    open .staff-preview/Continua-Staff.html
  else
    echo "Install the project dependencies with npm ci and try again."
    exit 1
  fi
fi
