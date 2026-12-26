# Rebuilds every sprite sheet and the tileset from the Lua sources, then exports them into greyvoth.com/public_html/ai_bored_meeting/.
# Usage: powershell -ExecutionPolicy Bypass -File art\tools\build_all.ps1 [-Hair midnight|platinum|ginger|violet|brown]
param([string]$Hair = "midnight")
$ErrorActionPreference = "Stop"
$ase = "C:\Program Files\Aseprite\Aseprite.exe"
$tools = $PSScriptRoot
$art = Split-Path $tools

function Run($argList) {
  $log = Join-Path $env:TEMP "aseprite_build.log"
  $p = Start-Process -Wait -PassThru -NoNewWindow -FilePath $ase -ArgumentList $argList -RedirectStandardOutput $log
  if ($p.ExitCode -ne 0) { throw "aseprite failed: $argList" }
}
function Sheet($file, $png, $json) {
  Run @("-b", "`"$file`"", "--sheet-type", "rows", "--split-tags", "--sheet", "`"$png`"",
        "--data", "`"$json`"", "--format", "json-array", "--list-tags")
}

Write-Host "hero..."
& "$tools\build_hero.ps1" -Hair $Hair | Out-Null
$hero = Join-Path $art "hero"
Sheet "$hero\ceo.aseprite" "$hero\ceo_sheet.png" "$hero\ceo_sheet.json"
Sheet "$hero\clone.aseprite" "$hero\clone_sheet.png" "$hero\clone_sheet.json"

Write-Host "robots..."
$robot = Join-Path $art "robot"
New-Item -ItemType Directory -Force $robot | Out-Null
Run @("-b", "--script-param", "out=`"$robot`"", "--script-param", "tools=`"$tools`"", "--script", "`"$tools\build_robot.lua`"")
foreach ($n in "robot", "manager", "intern") { Sheet "$robot\$n.aseprite" "$robot\${n}_sheet.png" "$robot\${n}_sheet.json" }

Write-Host "boss..."
$boss = Join-Path $art "boss"
New-Item -ItemType Directory -Force $boss | Out-Null
Run @("-b", "--script-param", "out=`"$boss`"", "--script-param", "tools=`"$tools`"", "--script", "`"$tools\build_boss.lua`"")
Sheet "$boss\boss.aseprite" "$boss\boss_sheet.png" "$boss\boss_sheet.json"

Write-Host "tiles..."
& "$tools\build_tiles.ps1" | Out-Null

Write-Host "export to the game folder..."
python "$tools\export_game_data.py"
