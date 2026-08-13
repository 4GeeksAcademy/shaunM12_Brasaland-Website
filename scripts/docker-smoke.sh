#!/usr/bin/env sh
# Quick HTTP smoke test for Docker Compose stack (run from repo root).
# Retries while backend/UI finish uv sync / Next boot after `docker compose up`.
set -e

ROOT_DIR=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
MAX_WAIT_SECONDS=${DOCKER_SMOKE_WAIT_SECONDS:-90}
SLEEP_SECONDS=3

http_code() {
  url=$1
  # Prefer curl's own 000 on connect failure; avoid appending a second "000".
  code=$(curl -sS -o /dev/null -w "%{http_code}" --connect-timeout 2 --max-time 5 "$url" 2>/dev/null) || code="000"
  # Normalize empty / garbage to 000.
  case "$code" in
    [12345][0-9][0-9]) printf "%s" "$code" ;;
    *) printf "000" ;;
  esac
}

is_http_ok() {
  code=$1
  expected=$2
  if [ "$expected" = "any" ]; then
    # Require a real HTTP response, not connection refused.
    case "$code" in
      [12345][0-9][0-9]) return 0 ;;
      *) return 1 ;;
    esac
  fi
  [ "$code" = "$expected" ]
}

wait_check() {
  name=$1
  url=$2
  expected=${3:-200}
  elapsed=0
  code="000"

  while [ "$elapsed" -lt "$MAX_WAIT_SECONDS" ]; do
    code=$(http_code "$url")
    if is_http_ok "$code" "$expected"; then
      printf "  OK   %-12s %s (%s)\n" "$name" "$url" "$code"
      return 0
    fi
    sleep "$SLEEP_SECONDS"
    elapsed=$((elapsed + SLEEP_SECONDS))
  done

  printf "  FAIL %-12s %s (got %s, want %s) after %ss\n" \
    "$name" "$url" "$code" "$expected" "$MAX_WAIT_SECONDS"
  return 1
}

env_value() {
  key=$1
  if [ ! -f "$ROOT_DIR/.env" ]; then
    return 1
  fi
  # shellcheck disable=SC2162
  while IFS= read line || [ -n "$line" ]; do
    case "$line" in
      "$key="*)
        printf "%s" "${line#*=}"
        return 0
        ;;
    esac
  done <"$ROOT_DIR/.env"
  return 1
}

mcpauth_secret_set() {
  secret=$(env_value MCPAUTH_REGISTRATION_SECRET || true)
  # Trim quotes/whitespace without printing the value.
  secret=$(printf "%s" "$secret" | tr -d '[:space:]' | tr -d '"' | tr -d "'")
  [ -n "$secret" ]
}

secret_hint() {
  echo ""
  echo "Hint: MCPAUTH_REGISTRATION_SECRET is empty in .env — MCP cannot start."
  echo "  1. Create a project at https://getmcpauth.dev/dashboard"
  echo "  2. Paste the registration secret into root .env:"
  echo "       MCPAUTH_REGISTRATION_SECRET=your-secret-here"
  echo "  3. Restart MCP:  docker compose up -d mcp"
  echo "  4. Re-run:       npm run docker:smoke"
}

failed=0
echo "=== Docker containers ==="
docker compose ps --format "table {{.Service}}\t{{.Status}}" 2>/dev/null || {
  echo "docker compose ps failed"
  exit 1
}

echo ""
echo "=== HTTP smoke (wait up to ${MAX_WAIT_SECONDS}s per check) ==="
wait_check "API docs"   "http://localhost:8000/docs" "200" || failed=1
wait_check "Website"    "http://localhost:3000" "200" || failed=1
wait_check "Backoffice" "http://localhost:3001" "any" || failed=1
if mcpauth_secret_set; then
  wait_check "MCP health" "http://localhost:8765/health" "200" || failed=1
else
  printf "  FAIL %-12s %s (skipped wait — secret missing)\n" \
    "MCP health" "http://localhost:8765/health"
  failed=1
  secret_hint
fi
wait_check "Flower"     "http://localhost:5555" "any" || failed=1

if [ "$failed" = 1 ]; then
  echo ""
  echo "One or more checks failed. Try: npm run docker:logs"
  exit 1
fi

echo ""
echo "All smoke checks passed."
