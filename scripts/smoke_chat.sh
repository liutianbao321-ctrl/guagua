#!/usr/bin/env bash
set -euo pipefail

API_BASE="${API_BASE:-http://127.0.0.1:8000}"

echo "[1/2] health"
curl -fsS "${API_BASE}/health"
echo

echo "[2/2] chat stream"
curl -N -fsS -X POST "${API_BASE}/api/chat" \
  -H 'Content-Type: application/json' \
  -d '{"message":"我下周面试能过吗？","master":"tiekou","method":"liuyao"}'
echo
