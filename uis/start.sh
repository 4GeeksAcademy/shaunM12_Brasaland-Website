#!/bin/sh
set -e

# Named Docker volumes can lag behind package.json / package-lock.json
# (e.g. missing recharts). Reinstall when the lockfile stamp is stale.
sync_app_deps() {
  app_dir="$1"
  cd "$app_dir"
  stamp="./node_modules/.brasaland-deps-lock"
  if [ ! -x ./node_modules/.bin/next ] \
    || [ ! -f "$stamp" ] \
    || ! cmp -s package-lock.json "$stamp"; then
    echo "[ui] Installing dependencies in $app_dir ..."
    npm install --no-fund --no-audit
    cp package-lock.json "$stamp"
  fi
}

sync_app_deps /app/uis/website
sync_app_deps /app/uis/backoffice

WEBSITE_PID=""
BACKOFFICE_PID=""
STOPPING=0

cleanup() {
  STOPPING=1
  if [ -n "$WEBSITE_PID" ]; then
    kill "$WEBSITE_PID" 2>/dev/null || true
  fi
  if [ -n "$BACKOFFICE_PID" ]; then
    kill "$BACKOFFICE_PID" 2>/dev/null || true
  fi
}

trap cleanup INT TERM

start_website() {
  cd /app/uis/website
  ./node_modules/.bin/next dev --webpack -p 3000 &
  WEBSITE_PID=$!
  echo "[ui] website pid=$WEBSITE_PID"
}

start_backoffice() {
  cd /app/uis/backoffice
  ./node_modules/.bin/next dev --webpack -p 3001 &
  BACKOFFICE_PID=$!
  echo "[ui] backoffice pid=$BACKOFFICE_PID"
}

start_website
start_backoffice

# Keep both apps alive: Next can exit on compile crashes while the sibling stays up.
while [ "$STOPPING" -eq 0 ]; do
  if ! kill -0 "$WEBSITE_PID" 2>/dev/null; then
    echo "[ui] website exited — restarting in 2s"
    sleep 2
    [ "$STOPPING" -eq 1 ] && break
    start_website
  fi
  if ! kill -0 "$BACKOFFICE_PID" 2>/dev/null; then
    echo "[ui] backoffice exited — restarting in 2s"
    sleep 2
    [ "$STOPPING" -eq 1 ] && break
    start_backoffice
  fi
  sleep 3
done

wait
