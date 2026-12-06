#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/mico/Projects-Linux/cleo"
URL="http://localhost:3000"

pkill -f "next-server" 2>/dev/null || true
pkill -f "next start" 2>/dev/null || true
sleep 0.5

cd "$APP_DIR"
nohup npm run start >/tmp/cleo-server.log 2>&1 &
echo $! > /tmp/cleo-server.pid
if [ -f "$APP_DIR/.next/BUILD_ID" ]; then
  cat "$APP_DIR/.next/BUILD_ID" > /tmp/cleo-build-id
fi

for _ in $(seq 1 30); do
  if curl -fsS "$URL" >/dev/null 2>&1; then
    echo "Cleo restarted on $URL (build $(cat /tmp/cleo-build-id 2>/dev/null || echo unknown))"
    exit 0
  fi
  sleep 0.5
done

echo "Cleo failed to start; check /tmp/cleo-server.log" >&2
exit 1
