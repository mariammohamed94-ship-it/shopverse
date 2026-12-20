#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
for d in auth-service services/* gateway frontend; do echo "== npm install in $d"; (cd "$d" && npm install --no-audit --no-fund); done
