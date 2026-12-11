#!/bin/bash
# usage: bash tests/qa/ui/run.sh <atlas|keys> [extra shot args]   (env SIZE=WxH, ONLY=a,b, TOP=1)
# Starts a private no-HMR Vite server, runs tests/qa/ui/<script>.ts through tools/shot.ts, stops the server.
cd "$(dirname "$0")/../../.."
SCRIPT=${1:-atlas}; shift
SIZE=${SIZE:-1920x1080}
PORT=$((5600 + RANDOM % 300))
mkdir -p .scratch/qa-ui
npx tsx tests/qa/ui/serve.ts $PORT > .scratch/qa-ui/serve-$PORT.log 2>&1 &
SP=$!
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:$PORT/ && break; sleep 0.5; done
SIZE=$SIZE npx tsx tools/shot.ts --url http://127.0.0.1:$PORT --size $SIZE --timeout 90000 --script tests/qa/ui/$SCRIPT.ts "$@" 2>&1 \
  | grep -v "^\s*at " | grep -E "saved|FAIL|ok:|after|hover|exception|PASS|KEY" | head -400
kill $SP 2>/dev/null
# Git Bash `kill` does not reach the Windows node children of npx: stop them by command line
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -match 'tests/qa/ui/serve.ts $PORT' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue }" >/dev/null 2>&1
exit 0
