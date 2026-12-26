# Regenerates art/tiles/tileset.* and a mockup room (uses art/hero/hero.aseprite).
$ase = "C:\Program Files\Aseprite\Aseprite.exe"
$tools = $PSScriptRoot
$art = Split-Path $tools
$out = Join-Path $art "tiles"
New-Item -ItemType Directory -Force $out | Out-Null

function Run($argList) {
  $log = Join-Path $env:TEMP "aseprite_build.log"
  $p = Start-Process -Wait -PassThru -NoNewWindow -FilePath $ase -ArgumentList $argList -RedirectStandardOutput $log
  if ($p.ExitCode -ne 0) { throw "aseprite failed: $argList" }
}

Run @("-b", "--script-param", "out=`"$out`"", "--script-param", "hero=`"$art\hero\hero.aseprite`"",
      "--script", "`"$tools\build_tiles.lua`"")
Run @("-b", "`"$out\tileset.png`"", "--scale", "4", "--save-as", "`"$out\tileset_4x.png`"")
Run @("-b", "`"$out\mockup.png`"", "--scale", "3", "--save-as", "`"$out\mockup_3x.png`"")
Get-ChildItem $out -File | Select-Object Name, Length
