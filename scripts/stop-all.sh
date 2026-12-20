#!/usr/bin/env bash
cd "$(dirname "$0")/.."
[ -f .logs/pids ] && xargs kill 2>/dev/null < .logs/pids; rm -f .logs/pids
pkill -f "dist/main.js" 2>/dev/null; pkill -f "next start" 2>/dev/null; pkill -f "gateway/server.js" 2>/dev/null
echo stopped
