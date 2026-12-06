#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/mico/Projects-Linux/cleo"
URL="http://localhost:3000"
PID_FILE="/tmp/cleo-server.pid"
BUILD_ID_FILE="/tmp/cleo-build-id"
CURRENT_BUILD_ID=""

if [ -f "$APP_DIR/.next/BUILD_ID" ]; then
  CURRENT_BUILD_ID=$(cat "$APP_DIR/.next/BUILD_ID")
fi

RUNNING_BUILD_ID=""
if [ -f "$BUILD_ID_FILE" ]; then
  RUNNING_BUILD_ID=$(cat "$BUILD_ID_FILE")
fi

# Restart server if a newer production build exists
if [ -n "$CURRENT_BUILD_ID" ] && [ "$CURRENT_BUILD_ID" != "$RUNNING_BUILD_ID" ]; then
  if [ -f "$PID_FILE" ]; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
    rm -f "$PID_FILE"
  fi
  pkill -f "$APP_DIR/node_modules/.bin/next start" 2>/dev/null || true
  pkill -f "next-server" 2>/dev/null || true
  sleep 0.5
fi

if ! curl -fsS "$URL" >/dev/null 2>&1; then
  cd "$APP_DIR"
  if [ -d "$APP_DIR/.next" ]; then
    nohup npm run start >/tmp/cleo-server.log 2>&1 &
    echo $! > "$PID_FILE"
    printf "%s" "$CURRENT_BUILD_ID" > "$BUILD_ID_FILE"
  else
    nohup npm run dev >/tmp/cleo-server.log 2>&1 &
    echo $! > "$PID_FILE"
  fi
  for _ in $(seq 1 30); do
    if curl -fsS "$URL" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
fi

exec /usr/bin/brave-browser-stable --app="$URL" --class=cleo
