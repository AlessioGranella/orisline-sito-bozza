#!/bin/zsh
# Ricompila e pubblica su GitHub Pages
cd "$(dirname "$0")" && python3 build.py && git add -A && git commit -m "${1:-Aggiornamento sito}" && git push
