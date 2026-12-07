#!/usr/bin/env bash
# Authoring helper: full check for one topic. Usage: scripts/check-topic.sh <topic-id>
set -e
id="$1"
python3 scripts/fix-raw-strings.py src/content/topics/*/*.ts
npx tsc -b
npm run verify 2>&1 | grep -v "npm notice" | tail -6
npm run build 2>&1 | grep -E "error|built in"
npx playwright test all-topics --project=desktop -g "$id" 2>&1 | grep -E "✘|passed|failed|Error" | head -8
TOPIC="$id" npx playwright test -c tests/review/pw.config.ts 2>&1 | grep -E "passed|failed"
