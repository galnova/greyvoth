#!/usr/bin/env bash
# Runs one scripted scenario through headless Chrome and saves a screenshot.
# Usage: tests/run.sh <name> "<scenario>" ["?query"]
#   tests/run.sh start "0:tap:Enter,30:tap:Enter,40:down:ArrowRight,@200"
#   tests/run.sh boss  "0:tap:Enter,30:tap:Enter,x:44,@400" "?level=3&god=1"
# Output: tests/out/<name>.png (state + JS errors are printed under the game view).
set -e
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$here/out"
chrome="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
url="file:///$(cd "$here" && pwd -W 2>/dev/null || pwd)/harness.html${3:-}#$2"
"$chrome" --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars \
  --window-size=1152,700 --virtual-time-budget=4000 --screenshot="$here/out/$1.png" "$url" 2>/dev/null
echo "tests/out/$1.png"
