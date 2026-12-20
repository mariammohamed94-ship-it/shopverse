#!/usr/bin/env bash
# Builds and starts every service locally (no Docker). Needs MongoDB on mongodb://127.0.0.1:27017
# and `./scripts/install-all.sh` already done. Stop everything with ./scripts/stop-all.sh
cd "$(dirname "$0")/.."
ROOT="$PWD"; LOGS="$ROOT/.logs"; mkdir -p "$LOGS"
export JWT_SECRET=${JWT_SECRET:-dev-secret} INTERNAL_KEY=${INTERNAL_KEY:-dev-internal-key}
for d in auth-service services/*; do
  name=$(basename "$d")
  ( cd "$ROOT/$d" && npm run build > "$LOGS/$name.build.log" 2>&1 ) || { echo "BUILD FAILED: $name (see .logs/$name.build.log)"; exit 1; }
  ( cd "$ROOT/$d" && nohup node dist/main.js > "$LOGS/$name.log" 2>&1 & echo $! >> "$LOGS/pids" )
  echo "started $name"
done
( cd "$ROOT/gateway" && nohup node server.js > "$LOGS/gateway.log" 2>&1 & echo $! >> "$LOGS/pids" ); echo "started gateway"
( cd "$ROOT/frontend" && npm run build > "$LOGS/frontend.build.log" 2>&1 ) || { echo "FRONTEND BUILD FAILED (see .logs/frontend.build.log)"; exit 1; }
( cd "$ROOT/frontend" && nohup npm start > "$LOGS/frontend.log" 2>&1 & echo $! >> "$LOGS/pids" )
echo "frontend  ->  http://localhost:3100   (wait ~10 seconds)"
