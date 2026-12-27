#!/usr/bin/env bash
# Собирает все игры и главную страницу в _site.
set -euo pipefail
cd "$(dirname "$0")/.."

games=(taptypist sudoku old-computer klondike)
rm -rf _site
cp -R site _site

for game in "${games[@]}"; do
  (cd "games/$game" && npm ci --no-audit --no-fund && npm run build)
  cp -R "games/$game/dist" "_site/$game"
done
