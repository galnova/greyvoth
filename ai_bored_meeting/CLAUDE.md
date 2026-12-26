# AI BORED MEETING (Greyvoth Studios)

A 16-bit sidescroller brawler by **Keith Jeter (aka Greyvoth)**. Keith is not a programmer: explain things in plain,
step-by-step language, and when he asks how to run something give **one exact command** (don't launch it for him).

## Where things are
- `greyvoth.com/public_html/ai_bored_meeting/` (outside this folder, in the website) – the playable game: vanilla JavaScript + HTML5 canvas (384x216, 60fps fixed step). No build step.
  - `game.js` engine (player, robots, bosses, physics/collision, HUD, menus, flow) · `levels.js` level layouts + intro crawls
  · `story.js` (Keith edits this himself – keep his wording) · `music.js` WebAudio chiptune tracks · `touch.js` phone controls
  · `assets.js` + `assets/` are GENERATED – never hand-edit.
- `art/tools/` – every sprite is drawn by Lua scripts run in Aseprite's CLI (`build_hero.lua` skeletal poses + tweening,
  `build_robot.lua`, `build_boss.lua`, `build_tiles.lua`, `lib_pixel.lua`). Rebuild everything with
  `powershell -ExecutionPolicy Bypass -File art\tools\build_all.ps1` (runs the builds, then `export_game_data.py` into the game folder).
- `tests/run.sh name "scenario" "?query"` drives `tests/harness.html` in headless Chrome and saves `tests/out/name.png`
  (state line + JS errors at the bottom). A new game now has 5 screens before play: start scenarios with
  `0:tap:Enter,20:tap:Enter,40:tap:Enter,60:tap:Enter,80:tap:Enter`. URL params: `?level=N&god=1&mute=1&rage=1|half&touch=1`.
- Play locally: double-click `play.bat` (or open `greyvoth.com/public_html/ai_bored_meeting/index.html`). Phone on same Wi-Fi: `serve.bat`.

## Story canon (Keith's decisions – keep them)
- Hero **Thom** (white shirt, rolled sleeves, long red tie, light steel glasses, spiky midnight-blue hair) carries a
  hand-written letter to HR to save his team at **Sorta Stuff Inc.**
- Worlds: OFFICE WORLD (The Old Timers Floor, daytime windows) · SERVER WORLD · WATER CLOSET WORLD (the AI hijacked the
  elevator: sewer + pristine washroom, hand wipes instead of coffee) · MAIN FRAME WORLD (sub-boss THOM.EXE, evil AI clone,
  taunt "ALL YOUR BASE BELONG TO ME, THOM!") · AI SANCTUM, subtitle "AKA HUMAN RESOURCES" (boss **THE AI CONSULTANT** –
  never "Chairman"; the CEO is tied up in the arena and freed on a win; the boss explodes and vanishes when beaten).
- Lose to the boss = bad ending, win = good ending. Game over text: "WE NEED TO DISCUSS YOUR PERFORMANCE."
- After the ending crawl: "A KEITH JETER GAME" card, then "GREYVOTH STUDIOS" card, then credits (must include
  "KEITH JETER / AKA GREYVOTH"), ending on "No AI can ever replace the human spirit."
- Look: excellent original 16-bit art (inspired by SNES-era action heroes / Kung Fu NES, never copied).

## Gameplay notes
- Chains (Double Dragon/TMNT style, tweened in-betweens): jab → rear cross → rising finisher; kick → rear-leg kick → arcing
  finisher. **Don't pop up move names** ("UPPERCUT!", "CRESCENT KICK!") and don't call them that to Keith.
- Rage meter: half bar = roundhouse (V), full = windmill. Dodge roll = double-tap. Grab a reeling robot by walking into it:
  Z knee, X throw. Heavy hits knock robots down. Punch-clock checkpoint mid-level. Breakable office junk.
- Deaths: electrocution (wires/zaps/lasers) and poison (sewer sludge) have their own animations.
- Collision: hand-written AABB, swept in ≤4px steps, one-way platforms, corner slide, separate attack/hurt boxes.
- Parallax: far wall layer (0.8x), sky/city behind windows (0.3x), perspective floor.

## Not done yet
- Two-player co-op (requested; needs a refactor since `P` is a single global player).

## Hosting
The playable game is in `greyvoth.com/public_html/ai_bored_meeting/` and goes live at `greyvoth.com/ai_bored_meeting/`. Only game files belong there.
This dev folder (art, tests, docs, scripts) sits outside `public_html`, so it is never served on the website.
