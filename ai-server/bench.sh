#!/usr/bin/env bash
set -euo pipefail
out="runs/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$out"
for users in 1 2 5 10 20; do
  for scenario in chat document agent; do
    docker compose run --rm -e CASE="$scenario" -e USERS="$users" k6 2>&1 | tee "$out/$users-$scenario.log"
  done
done
