# Regenerates art/hero/hero.aseprite and exports the sprite sheet.
# Pass -Hair <midnight|platinum|ginger|violet|brown> to swap the look.
param([string]$Hair = "midnight")
$ase = "C:\Program Files\Aseprite\Aseprite.exe"
$tools = $PSScriptRoot
$out = Join-Path (Split-Path $tools) "hero"
New-Item -ItemType Directory -Force $out | Out-Null

function Run($argList) {
  $log = Join-Path $env:TEMP "aseprite_build.log"
  $p = Start-Process -Wait -PassThru -NoNewWindow -FilePath $ase -ArgumentList $argList -RedirectStandardOutput $log
  if ($p.ExitCode -ne 0) { throw "aseprite failed: $argList" }
}

Run @("-b", "--script-param", "out=`"$out`"", "--script-param", "tools=`"$tools`"", "--script-param", "hair=$Hair",
      "--script-param", "variants=1", "--script", "`"$tools\build_hero.lua`"")
Run @("-b", "`"$out\hair_variants.png`"", "--scale", "4", "--save-as", "`"$out\hair_variants_4x.png`"")
# Traditional sheet: one row per animation tag, 64x64 cells.
Run @("-b", "`"$out\hero.aseprite`"", "--sheet-type", "rows", "--split-tags",
      "--sheet", "`"$out\hero_sheet.png`"", "--data", "`"$out\hero_sheet.json`"",
      "--format", "json-array", "--list-tags")
# 4x preview for viewing.
Run @("-b", "`"$out\hero.aseprite`"", "--scale", "4", "--sheet-type", "rows", "--split-tags",
      "--sheet", "`"$out\hero_sheet_4x.png`"")
# Animated GIF per tag (4x) for quick review.
$prev = Join-Path $out "preview"
New-Item -ItemType Directory -Force $prev | Out-Null
foreach ($tag in "idle", "turn", "walk", "punch", "kick", "jumpkick", "crouchpunch", "crouchkick", "jumppunch", "jump", "crouch", "hurt", "ko", "shock", "windmill", "roundhouse", "uppercut", "crescent", "punch2", "kick2", "poison") {
  Run @("-b", "`"$out\hero.aseprite`"", "--tag", $tag, "--scale", "4", "--save-as", "`"$prev\$tag.gif`"")
}
Get-ChildItem $out -Recurse -File | Select-Object Name, Length
