#!/usr/bin/env sh
# Quick HTTP smoke test for Docker Compose stack (run from repo root).
set -e

check() {
  name=$1
  url=$2
  expected=${3:-200}
  code=$(curl -s -o /dev/null -w "%{http_code}" "$url" || echo "000")
  if [ "$code" = "$expected" ] || [ "$expected" = "any" ]; then
    printf "  OK   %-12s %s (%s)\n" "$name" "$url" "$code"
  else
    printf "  FAIL %-12s %s (got %s, want %s)\n" "$name" "$url" "$code" "$expected"
    failed=1
  fi
}

failed=0
echo "=== Docker containers ==="
docker compose ps --format "table {{.Service}}\t{{.Status}}" 2>/dev/null || {
  echo "docker compose ps failed"
  exit 1
}

echo ""
echo "=== HTTP smoke ==="
check "API docs"   "http://localhost:8000/docs" "200"
check "Website"    "http://localhost:3000" "200"
check "Backoffice" "http://localhost:3001" "any"
check "MCP health" "http://localhost:8765/health" "200"
check "Flower"     "http://localhost:5555" "any"

if [ "$failed" = 1 ]; then
  echo ""
  echo "One or more checks failed. Try: npm run docker:logs"
  exit 1
fi

echo ""
echo "All smoke checks passed."
