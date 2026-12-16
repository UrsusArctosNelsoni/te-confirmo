#!/usr/bin/env bash
set -eu

# Git's local config is shared by worktrees and survives branch changes.
port=${1:-$(git config --local --get teconfirmo.previewPort || true)}
if [[ -z "$port" ]]; then
  read -r -p "Port from your existing event's Codespaces preview URL (for example 5174): " port
fi
if [[ ! "$port" =~ ^[1-9][0-9]{0,4}$ ]] || (( port > 65535 )); then
  echo "Enter the numeric port from the preview where you saved your event." >&2
  exit 1
fi

git config --local teconfirmo.previewPort "$port"
echo "Opening the dev server on your saved port $port. If it is busy, reuse that preview or stop its old server with Ctrl+C."
exec npm run dev -- --host 0.0.0.0 --port "$port" --strictPort
