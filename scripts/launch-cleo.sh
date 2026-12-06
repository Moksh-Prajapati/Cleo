#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/mico/Projects-Linux/cleo"
URL="http://localhost:3000"

if ! curl -fsS "$URL" >/dev/null 2>&1; then
  cd "$APP_DIR"
  if [ -d "$APP_DIR/.next" ]; then
    nohup npm run start >/tmp/cleo-server.log 2>&1 &
  else
    nohup npm run dev >/tmp/cleo-server.log 2>&1 &
  fi
  for _ in $(seq 1 30); do
    if curl -fsS "$URL" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
fi

exec /usr/bin/brave-browser-stable --app="$URL" --class=cleo
